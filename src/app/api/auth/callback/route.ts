import { NextResponse, type NextRequest } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';

/**
 * Подтверждение email: ссылка из письма Supabase ведёт на /api/auth/callback?code=...
 * Меняем код на сессию (exchangeCodeForSession) — @supabase/ssr запишет cookie,
 * и пользователь сразу окажется авторизованным.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get('code');

  if (code) {
    const supabase = createServerSupabaseClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      return NextResponse.redirect(new URL('/', origin));
    }

    console.error('[auth/callback] не удалось обменять код на сессию:', error.message);
  }

  const failureUrl = new URL('/login', origin);
  failureUrl.searchParams.set('error', 'confirm');
  return NextResponse.redirect(failureUrl);
}
