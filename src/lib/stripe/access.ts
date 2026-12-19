import type Stripe from 'stripe';
import { stripe } from '@/lib/stripe/server';

/**
 * Как из Checkout Session определяется пользователь.
 * ВАЖНО: то же правило продублировано в src/lib/stripe/webhook.ts (функция userIdOf) —
 * при изменении правьте оба места, иначе запись платежа и его проверка разойдутся.
 */
export function checkoutSessionUserId(session: Stripe.Checkout.Session): string | null {
  return session.client_reference_id ?? session.metadata?.user_id ?? null;
}

export interface PaidSession {
  id: string;
  userId: string | null;
  priceKey: string | null;
  /** Сумма в минорных единицах валюты (центы), как её отдаёт Stripe. */
  amount: number | null;
  currency: string | null;
}

/**
 * Серверная проверка факта оплаты для страницы /success.
 * Значению session_id из URL доверять нельзя, поэтому сессия запрашивается напрямую у Stripe
 * и подтверждается только её payment_status === 'paid'.
 * Возвращает null, если id пустой, сессия не найдена, не оплачена или запрос не удался.
 */
export async function retrievePaidSession(sessionId: string): Promise<PaidSession | null> {
  if (!sessionId) {
    return null;
  }

  let session: Stripe.Checkout.Session;
  try {
    session = await stripe.checkout.sessions.retrieve(sessionId);
  } catch {
    return null;
  }

  if (session.payment_status !== 'paid') {
    return null;
  }

  return {
    id: session.id,
    userId: checkoutSessionUserId(session),
    priceKey: session.metadata?.price_key ?? null,
    amount: session.amount_total ?? null,
    currency: session.currency ?? null,
  };
}
