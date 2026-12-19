import { NextResponse } from 'next/server';
import {
  createServerSupabaseClient,
  getAuthenticatedUserId,
} from '@/lib/supabase/server';

/**
 * Облачное состояние тамагочи Барсика (задача 9, P3).
 *
 * GET  → состояние текущего пользователя (или null, если ещё не сохранялось).
 * PUT  → upsert состояния текущего пользователя.
 *
 * Кто пользователь — определяется ТОЛЬКО cookie-сессией Supabase (getAuthenticatedUserId);
 * чтение/запись идут cookie-клиентом под RLS-политиками user_id = auth.uid(),
 * service_role не используется. Плюс слой middleware уже требует сессию на /api/*.
 *
 * Ванильный скрипт тамагочи (assets/tamagotchi/tamagotchi.js) не умеет импортировать TS-клиент
 * Supabase, поэтому общается с этим роутом обычным fetch с cookie (credentials: same-origin).
 */

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Лимит размера состояния; на клиенте flush идёт с keepalive (лимит браузера ~64 КБ — с запасом). */
const MAX_STATE_BYTES = 16 * 1024;

// Белый список полей объекта S и их типов. Всё лишнее отбрасывается (гигиена второго пишущего API).
const NUMBER_KEYS = ['hunger', 'mood', 'energy', 'clean', 'care', 'born', 'last', 'games', 'fish'] as const;
const BOOLEAN_KEYS = ['musicOn'] as const;
const STRING_KEYS = ['musicMode', 'roomStyle'] as const;
const STRING_ARRAY_KEYS = ['achievements', 'owned', 'worn'] as const;

const MAX_STRING = 64;
const MAX_ARRAY = 200;

/**
 * Приводит входное состояние к безопасному виду: только известные ключи и корректные типы,
 * без лишних/вложенных значений. Возвращает null, если вход — не плоский объект.
 */
function sanitizeState(input: unknown): Record<string, unknown> | null {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) {
    return null;
  }
  const src = input as Record<string, unknown>;
  const out: Record<string, unknown> = {};

  for (const key of NUMBER_KEYS) {
    const value = src[key];
    if (typeof value === 'number' && Number.isFinite(value)) {
      out[key] = value;
    }
  }
  for (const key of BOOLEAN_KEYS) {
    const value = src[key];
    if (typeof value === 'boolean') {
      out[key] = value;
    }
  }
  for (const key of STRING_KEYS) {
    const value = src[key];
    if (typeof value === 'string') {
      out[key] = value.slice(0, MAX_STRING);
    }
  }
  for (const key of STRING_ARRAY_KEYS) {
    const value = src[key];
    if (Array.isArray(value)) {
      out[key] = value
        .filter((item): item is string => typeof item === 'string')
        .slice(0, MAX_ARRAY)
        .map((item) => item.slice(0, MAX_STRING));
    }
  }

  return out;
}

export async function GET(request: Request) {
  const userId = await getAuthenticatedUserId(request);
  if (!userId) {
    return NextResponse.json({ error: 'Требуется авторизация' }, { status: 401 });
  }

  const supabase = createServerSupabaseClient();
  const { data, error } = await supabase
    .from('tamagotchi_state')
    .select('state, version, updated_at')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    console.error('[tamagotchi/state] не удалось прочитать состояние:', error.message);
    return NextResponse.json({ error: 'Ошибка чтения состояния' }, { status: 500 });
  }

  return NextResponse.json({
    state: data?.state ?? null,
    version: data?.version ?? 1,
    updatedAt: data?.updated_at ?? null,
  });
}

export async function PUT(request: Request) {
  const userId = await getAuthenticatedUserId(request);
  if (!userId) {
    return NextResponse.json({ error: 'Требуется авторизация' }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Некорректный JSON' }, { status: 400 });
  }

  const state = sanitizeState((body as { state?: unknown } | null)?.state);
  if (!state) {
    return NextResponse.json({ error: 'Некорректное состояние' }, { status: 400 });
  }

  if (Buffer.byteLength(JSON.stringify(state), 'utf8') > MAX_STATE_BYTES) {
    return NextResponse.json({ error: 'Состояние слишком большое' }, { status: 413 });
  }

  const updatedAt = new Date().toISOString();
  const supabase = createServerSupabaseClient();
  const { error } = await supabase
    .from('tamagotchi_state')
    .upsert({ user_id: userId, state, updated_at: updatedAt });

  if (error) {
    console.error('[tamagotchi/state] не удалось записать состояние:', error.message);
    return NextResponse.json({ error: 'Ошибка записи состояния' }, { status: 500 });
  }

  return NextResponse.json({ ok: true, updatedAt });
}
