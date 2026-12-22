import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { hasEntitlement } from '@/lib/supabase/entitlements';
import { getAuthenticatedUserId } from '@/lib/supabase/server';
import { PAYWALL_ENABLED } from '@/lib/paywall';

/**
 * Отдача ассетов 3D-тамагочи (задача 8, P3).
 *
 * Скрипты физически лежат вне public/ — в assets/tamagotchi/ (каталог статически не отдаётся),
 * поэтому добраться до них можно только через этот хендлер. URL загрузки не меняются:
 * next.config.mjs (rewrites().beforeFiles) перехватывает /lib/three.min.js и /js/{cat3d,music,tamagotchi}.js
 * и уводит сюда на /api/assets/...; middleware эти пути пропускает (matcher исключает *.js), поэтому
 * гейт обязан жить здесь.
 *
 * Пока PAYWALL_ENABLED выключен (оплаты нет), ассеты отдаются без проверки entitlement.
 * При включённом флаге доступ проверяется через hasEntitlement(userId, 'cat_premium_month')
 * (cookie-клиент под RLS, ошибка чтения → deny); без активного entitlement — 403.
 */

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface AssetEntry {
  /** Имя файла внутри assets/tamagotchi/. */
  file: string;
  /** MIME-тип, с которым отдаём (иначе браузер может не исполнить скрипт). */
  contentType: string;
}

/**
 * Белый список: ключ — путь запроса (то, что после /api/assets/), значение — файл и MIME.
 * Всё, чего нет в списке, отдаём как 404 (не пробрасываем произвольный путь к файловой системе).
 */
const ASSETS: Record<string, AssetEntry> = {
  'lib/three.min.js': { file: 'three.min.js', contentType: 'text/javascript; charset=utf-8' },
  'js/cat3d.js': { file: 'cat3d.js', contentType: 'text/javascript; charset=utf-8' },
  'js/music.js': { file: 'music.js', contentType: 'text/javascript; charset=utf-8' },
  'js/tamagotchi.js': { file: 'tamagotchi.js', contentType: 'text/javascript; charset=utf-8' },
};

/**
 * В dev кэш отключён, чтобы правки ассетов не залипали в браузере на год; в prod — год.
 * private обязателен: контент авторизационный, общий/CDN-кэш не должен отдавать его другому.
 */
const CACHE_CONTROL =
  process.env.NODE_ENV === 'production'
    ? 'private, max-age=31536000, immutable'
    : 'no-store';

export async function GET(
  _request: Request,
  { params }: { params: { path: string[] } }
) {
  const key = (params.path ?? []).join('/');
  const asset = ASSETS[key];

  if (!asset) {
    return new NextResponse('Not found', { status: 404 });
  }

  if (PAYWALL_ENABLED) {
    const userId = await getAuthenticatedUserId();
    if (!userId || !(await hasEntitlement(userId, 'cat_premium_month'))) {
      return new NextResponse('Forbidden', { status: 403 });
    }
  }

  let data: Buffer;
  try {
    data = await readFile(path.join(process.cwd(), 'assets', 'tamagotchi', asset.file));
  } catch {
    return new NextResponse('Not found', { status: 404 });
  }

  // BodyInit не принимает Buffer напрямую — оборачиваем в Uint8Array (тело без изменений).
  const body = new Uint8Array(data);

  return new NextResponse(body, {
    status: 200,
    headers: {
      'Content-Type': asset.contentType,
      'Content-Length': String(body.byteLength),
      'Cache-Control': CACHE_CONTROL,
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
