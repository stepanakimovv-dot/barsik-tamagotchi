import type { SupabaseClient } from '@supabase/supabase-js';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export interface GrantEntitlementInput {
  userId: string;
  productKey: string;
  sourcePaymentId: string;
  accessUntil: string;
}

/**
 * Серверная выдача права доступа для webhook (service_role, без cookie-сессии).
 * Идемпотентность: unique (source_payment_id, product_key) + ignoreDuplicates.
 * Повторная доставка события не продлевает срок и не создаёт дубль.
 */
export async function grantEntitlementForPayment(
  supabase: SupabaseClient,
  input: GrantEntitlementInput
): Promise<void> {
  const { error } = await supabase.from('entitlements').upsert(
    {
      user_id: input.userId,
      product_key: input.productKey,
      status: 'active',
      access_until: input.accessUntil,
      source_payment_id: input.sourcePaymentId,
    },
    { onConflict: 'source_payment_id,product_key', ignoreDuplicates: true }
  );

  if (error) {
    throw new Error(
      `Не удалось выдать доступ ${input.productKey} по платежу ${input.sourcePaymentId}: ${error.message}`
    );
  }
}

/**
 * Проверка активного права текущего пользователя через cookie-сессию и RLS.
 * Идентичность должна совпадать с cookie-пользователем; ошибка/нет сессии → deny.
 */
export async function hasEntitlement(
  userId: string | null | undefined,
  productKey: string
): Promise<boolean> {
  if (!userId || !productKey) {
    return false;
  }

  try {
    const supabase = createServerSupabaseClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();
    if (authError || !user || user.id !== userId) {
      return false;
    }

    const now = new Date().toISOString();
    const { data, error } = await supabase
      .from('entitlements')
      .select('id')
      .eq('user_id', userId)
      .eq('product_key', productKey)
      .eq('status', 'active')
      .or(`access_until.is.null,access_until.gt.${now}`)
      .limit(1);

    if (error) {
      console.error('[entitlements] не удалось проверить доступ:', error.message);
      return false;
    }

    return (data ?? []).length > 0;
  } catch (error) {
    console.error(
      '[entitlements] ошибка проверки доступа:',
      error instanceof Error ? error.message : 'неизвестная ошибка'
    );
    return false;
  }
}
