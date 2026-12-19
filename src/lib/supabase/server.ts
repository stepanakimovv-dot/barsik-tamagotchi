import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';
import { createClient as createSupabaseJsClient } from '@supabase/supabase-js';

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

/**
 * Серверный клиент Supabase с cookie-сессией (@supabase/ssr).
 * Сессия читается из cookie текущего запроса, обновлённые токены записываются обратно.
 * Кодирование cookie — base64url (совпадает с браузерным клиентом по умолчанию).
 * Создавайте новый клиент на каждый запрос — не переиспользуйте между запросами.
 */
export function createServerSupabaseClient() {
  const cookieStore = cookies();

  return createServerClient(supabaseEnv.url, supabaseEnv.anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Запись cookie недоступна в текущем контексте (например, Server Component
          // с доступом только на чтение). В Route Handler запись работает.
        }
      },
    },
  });
}

/** Извлекает access token из заголовка Authorization: Bearer. */
function getBearerToken(request: Request): string | null {
  const header = request.headers.get('authorization');
  if (!header) {
    return null;
  }
  const [scheme, token] = header.split(' ');
  if (scheme?.toLowerCase() !== 'bearer' || !token) {
    return null;
  }
  return token;
}

/**
 * Возвращает id авторизованного пользователя или null без авторизации.
 * Основной путь — cookie-сессия Supabase (sb-<ref>-auth-token): клиент @supabase/ssr
 * читает её из cookie запроса и при необходимости обновляет токены.
 * Фолбэк для API-клиентов — заголовок Authorization: Bearer <access_token>.
 */
export async function getAuthenticatedUserId(request?: Request): Promise<string | null> {
  const supabase = createServerSupabaseClient();
  const { data, error } = await supabase.auth.getUser();

  if (!error && data.user) {
    return data.user.id;
  }

  const bearerToken = request ? getBearerToken(request) : null;
  if (!bearerToken) {
    return null;
  }

  const bearerClient = createSupabaseJsClient(supabaseEnv.url, supabaseEnv.anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: bearerData, error: bearerError } = await bearerClient.auth.getUser(bearerToken);

  if (bearerError || !bearerData.user) {
    return null;
  }

  return bearerData.user.id;
}

/**
 * Email авторизованного пользователя или null без авторизации.
 * Используется в шапке сайта (src/components/site-header.tsx).
 */
export async function getAuthenticatedUserEmail(): Promise<string | null> {
  const supabase = createServerSupabaseClient();
  const { data, error } = await supabase.auth.getUser();

  if (error || !data.user) {
    return null;
  }

  return data.user.email ?? null;
}
