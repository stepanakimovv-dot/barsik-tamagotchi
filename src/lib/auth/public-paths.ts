/**
 * Маршруты, доступные без авторизации.
 * Всё остальное (включая /gallery, /learn, /api/assets, /api/payments/checkout)
 * требует сессии Supabase.
 *
 * Вынесено из middleware в отдельный модуль, чтобы покрыть правило unit-тестами.
 */
export const PUBLIC_PATHS = [
  '/',
  '/projects',
  '/tesla',
  '/programming',
  '/blog',
  '/travel',
  '/support',
  '/about',
  '/tamagotchi',
  '/login',
  '/register',
  '/success',
  '/cancel',
  '/api/payments/yookassa/webhook',
  '/api/auth/callback',
  '/free',
  '/thanks',
  '/legal',
  '/api/leads',
] as const;

/**
 * Публичен ли путь. Совпадение точное или по вложенному пути:
 * `/legal` открывает `/legal` и `/legal/*`, но не `/legalize`.
 * Для `/` вложенность не применяется: публичен только сам корень.
 */
export function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.some(
    (publicPath) => pathname === publicPath || pathname.startsWith(`${publicPath}/`)
  );
}
