/**
 * Маршруты, доступные без авторизации.
 * Всё остальное (включая /, /tamagotchi, /api/assets, /learn, /api/stripe/checkout)
 * требует сессии Supabase.
 *
 * Вынесено из middleware в отдельный модуль, чтобы покрыть правило unit-тестами.
 */
export const PUBLIC_PATHS = [
  '/login',
  '/register',
  '/success',
  '/cancel',
  '/api/stripe/webhook',
  '/api/auth/callback',
  '/free',
  '/thanks',
  '/legal',
  '/api/leads',
] as const;

/**
 * Публичен ли путь. Совпадение точное или по вложенному пути:
 * `/legal` открывает `/legal` и `/legal/*`, но не `/legalize`.
 */
export function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.some(
    (publicPath) => pathname === publicPath || pathname.startsWith(`${publicPath}/`)
  );
}
