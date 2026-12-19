import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Supabase: задайте NEXT_PUBLIC_SUPABASE_URL и NEXT_PUBLIC_SUPABASE_ANON_KEY в .env.local'
  );
}

const supabaseEnv: { url: string; anonKey: string } = {
  url: supabaseUrl,
  anonKey: supabaseAnonKey,
};

export interface MiddlewareAuth {
  /** Ответ, в который @supabase/ssr записал обновлённые токены сессии (cookie). */
  response: NextResponse;
  /** id авторизованного пользователя или null. */
  userId: string | null;
}

/**
 * Проверка авторизации в контексте middleware.
 *
 * Контекстный аналог getAuthenticatedUserId() из src/lib/supabase/server.ts: там
 * cookies() из next/headers недоступен в middleware, поэтому cookie-адаптер читает
 * cookie из запроса, а обновлённые токены пишет прямо в ответ (продление сессии на
 * каждом запросе — refresh token rotation).
 */
export async function getMiddlewareAuth(request: NextRequest): Promise<MiddlewareAuth> {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(supabaseEnv.url, supabaseEnv.anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  const { data, error } = await supabase.auth.getUser();

  return { response, userId: !error && data.user ? data.user.id : null };
}
