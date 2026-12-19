import { createServerSupabaseClient } from '@/lib/supabase/server';

export type PaymentStatus = 'paid' | 'failed';

export interface PaymentRecord {
  id: string;
  price_key: string | null;
  amount: number | null;
  currency: string | null;
  status: PaymentStatus;
  created_at: string;
}

/**
 * Платежи текущего пользователя.
 * Читаем cookie-клиентом (@supabase/ssr): RLS-политика payments_select_own
 * (user_id = auth.uid()) сама ограничивает выборку своим пользователем,
 * поэтому ключ service_role здесь не нужен и не должен использоваться.
 */
export async function getCurrentUserPayments(): Promise<PaymentRecord[]> {
  const supabase = createServerSupabaseClient();
  const { data, error } = await supabase
    .from('payments')
    .select('id, price_key, amount, currency, status, created_at')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('[payments] не удалось прочитать платежи:', error.message);
    return [];
  }

  return (data ?? []) as PaymentRecord[];
}

/**
 * Есть ли у текущего пользователя хотя бы один оплаченный платёж.
 * Основа гейтинга премиум-доступа: строку в payments создаёт вебхук Stripe.
 */
export async function hasPremiumAccess(): Promise<boolean> {
  const supabase = createServerSupabaseClient();
  const { data, error } = await supabase
    .from('payments')
    .select('id')
    .eq('status', 'paid')
    .limit(1);

  if (error) {
    console.error('[payments] не удалось проверить премиум-доступ:', error.message);
    return false;
  }

  return (data ?? []).length > 0;
}
