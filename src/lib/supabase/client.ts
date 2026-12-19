import { createBrowserClient } from '@supabase/ssr';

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
 * Браузерный клиент Supabase (@supabase/ssr).
 * В отличие от @supabase/supabase-js, сессия сохраняется в cookie (base64url), а не в
 * localStorage, поэтому серверный клиент (src/lib/supabase/server.ts) может прочитать её
 * из cookie запроса. Клиент мемоизируется (@supabase/ssr singleton) — вызывать можно на
 * каждый рендер без создания дублей.
 */
export function createBrowserSupabaseClient() {
  return createBrowserClient(supabaseEnv.url, supabaseEnv.anonKey);
}
