import { NextResponse } from 'next/server';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import { checkRateLimit } from '@/lib/leads/rate-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_EMAIL_LENGTH = 254;
const MAX_NAME_LENGTH = 100;
const MAX_SOURCE_LENGTH = 64;
const MAX_UTM_LENGTH = 200;

function jsonError(message: string, status: number, headers?: HeadersInit) {
  return NextResponse.json({ error: message }, { status, headers });
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return null;
  }
  return value as Record<string, unknown>;
}

function cleanText(value: unknown, maxLength: number): string | null {
  if (typeof value !== 'string') {
    return null;
  }
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }
  return trimmed.slice(0, maxLength);
}

function isHoneypotFilled(value: unknown): boolean {
  if (typeof value === 'string') {
    return value.trim().length > 0;
  }
  return value !== undefined && value !== null && value !== false;
}

function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) {
      return first;
    }
  }
  const realIp = request.headers.get('x-real-ip')?.trim();
  return realIp || 'unknown';
}

/**
 * POST /api/leads
 * Публичная заявка из лид-магнита /free.
 * Тело: { email, name?, consent: true, website?, source?, utm_source?, utm_medium?, utm_campaign? }
 */
export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return jsonError('Некорректный JSON в теле запроса', 400);
  }

  const body = asRecord(payload);
  if (!body) {
    return jsonError('Некорректный формат запроса', 400);
  }

  // Honeypot: бот заполнил скрытое поле — отвечаем как на успех, но ничего не пишем.
  if (isHoneypotFilled(body.website)) {
    return NextResponse.json({ ok: true }, { status: 200 });
  }

  const rate = checkRateLimit(getClientIp(request));
  if (!rate.allowed) {
    return jsonError('Слишком много заявок. Попробуйте через минуту.', 429, {
      'Retry-After': String(rate.retryAfterSec),
    });
  }

  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (!email || email.length > MAX_EMAIL_LENGTH || !EMAIL_RE.test(email)) {
    return jsonError('Некорректный email', 400);
  }

  if (body.consent !== true) {
    return jsonError('Необходимо согласие на обработку персональных данных', 400);
  }

  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    console.error(
      '[api/leads] Supabase не настроен (нужны NEXT_PUBLIC_SUPABASE_URL и SUPABASE_SERVICE_ROLE_KEY)'
    );
    return jsonError('Сервис временно недоступен', 503);
  }

  const { error } = await supabase.from('leads').upsert(
    {
      email,
      name: cleanText(body.name, MAX_NAME_LENGTH),
      source: cleanText(body.source, MAX_SOURCE_LENGTH) ?? 'free',
      utm_source: cleanText(body.utm_source, MAX_UTM_LENGTH),
      utm_medium: cleanText(body.utm_medium, MAX_UTM_LENGTH),
      utm_campaign: cleanText(body.utm_campaign, MAX_UTM_LENGTH),
      consent_at: new Date().toISOString(),
      status: 'new',
    },
    { onConflict: 'email', ignoreDuplicates: true }
  );

  if (error) {
    console.error('[api/leads] не удалось сохранить заявку:', error.message);
    return jsonError('Не удалось сохранить заявку', 500);
  }

  // Дубликат email (ON CONFLICT DO NOTHING) тоже возвращает 200 — не раскрываем базу.
  return NextResponse.json({ ok: true }, { status: 200 });
}

export async function GET() {
  return jsonError('Method Not Allowed', 405, { Allow: 'POST' });
}
