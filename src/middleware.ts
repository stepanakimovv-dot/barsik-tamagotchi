import { NextResponse, type NextRequest } from 'next/server';
import { getMiddlewareAuth } from '@/lib/supabase/middleware';

/**
 * Маршруты, доступные без авторизации.
 * Всё остальное (включая / и /api/stripe/checkout) требует сессии Supabase.
 */
const PUBLIC_PATHS = [
  '/login',
  '/register',
  '/success',
  '/cancel',
  '/api/stripe/webhook',
  '/api/auth/callback',
];

function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.some(
    (publicPath) => pathname === publicPath || pathname.startsWith(`${publicPath}/`)
  );
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const { response, userId } = await getMiddlewareAuth(request);

  // Авторизован — пропускаем; response несёт обновлённые токены сессии.
  if (userId || isPublicPath(pathname)) {
    return response;
  }

  // API без авторизации: 401, чтобы не подменять JSON-ответ HTML-страницей логина.
  if (pathname.startsWith('/api/')) {
    return NextResponse.json({ error: 'Требуется авторизация' }, { status: 401 });
  }

  const loginUrl = request.nextUrl.clone();
  loginUrl.pathname = '/login';
  loginUrl.search = '';
  return NextResponse.redirect(loginUrl);
}

export const config = {
  // Все пути, кроме статики Next и любых файлов с расширением (js, mid, шрифты, картинки и т.п.),
  // которые должны отдаваться публично.
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.[^/]*$).*)'],
};
