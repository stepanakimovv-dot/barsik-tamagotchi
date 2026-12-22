import type Stripe from 'stripe';
import { getServerPrice } from '@/lib/stripe/prices';
import { stripe } from '@/lib/stripe/server';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import { grantEntitlementForPayment } from '@/lib/supabase/entitlements';

/** Журнал событий: первичный ключ id = event.id, поэтому повторная вставка = дубликат. */
const EVENTS_TABLE = 'stripe_events';
/** Платежи: первичный ключ id = Checkout Session id (для отказа — id PaymentIntent). */
const PAYMENTS_TABLE = 'payments';
/** Код нарушения уникальности в PostgreSQL. */
const UNIQUE_VIOLATION = '23505';
/** Длительность суток для расчёта access_until из accessDays каталога. */
const DAY_MS = 24 * 60 * 60 * 1000;

export type HandleResult =
  | { status: 'processed' | 'duplicate' | 'ignored' }
  | { status: 'unconfigured' };

interface PaymentRow {
  id: string;
  user_id: string | null;
  price_key: string | null;
  amount: number | null;
  currency: string | null;
  status: 'paid' | 'failed';
  payment_intent_id: string | null;
  updated_at: string;
}

function paymentIntentIdOf(session: Stripe.Checkout.Session): string | null {
  const intent = session.payment_intent;
  if (typeof intent === 'string') {
    return intent;
  }
  return intent?.id ?? null;
}

function userIdOf(session: Stripe.Checkout.Session): string | null {
  return session.client_reference_id ?? session.metadata?.user_id ?? null;
}

async function upsertPayment(
  supabase: NonNullable<ReturnType<typeof getSupabaseAdminClient>>,
  row: PaymentRow
): Promise<void> {
  const { error } = await supabase.from(PAYMENTS_TABLE).upsert(row, { onConflict: 'id' });
  if (error) {
    throw new Error(`Не удалось записать платёж ${row.id}: ${error.message}`);
  }
}

/** В Checkout метаданные остаются на сессии, поэтому ищем её по PaymentIntent. */
async function findSessionByPaymentIntent(
  paymentIntentId: string
): Promise<Stripe.Checkout.Session | null> {
  const sessions = await stripe.checkout.sessions.list({
    payment_intent: paymentIntentId,
    limit: 1,
  });
  return sessions.data[0] ?? null;
}

/**
 * Обрабатывает событие Stripe: сначала пишет его в журнал (идемпотентность по event.id),
 * затем обновляет статус платежа в Supabase и при оплате выдаёт entitlement по каталогу.
 * Ошибка обработки → исключение (роут отдаст 500,
 * Stripe повторит доставку), запись в журнале при этом снимается.
 */
export async function handleStripeEvent(event: Stripe.Event): Promise<HandleResult> {
  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    console.warn(
      `[stripe/webhook] Supabase не настроен (нужны NEXT_PUBLIC_SUPABASE_URL и SUPABASE_SERVICE_ROLE_KEY): событие ${event.id} (${event.type}) не записано`
    );
    return { status: 'unconfigured' };
  }

  const { error: insertError } = await supabase
    .from(EVENTS_TABLE)
    .insert({ id: event.id, type: event.type, payload: event });

  if (insertError) {
    if (insertError.code === UNIQUE_VIOLATION) {
      return { status: 'duplicate' };
    }
    throw new Error(`Не удалось записать событие ${event.id}: ${insertError.message}`);
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        const isPaid = session.payment_status === 'paid';

        await upsertPayment(supabase, {
          id: session.id,
          user_id: userIdOf(session),
          price_key: session.metadata?.price_key ?? null,
          amount: session.amount_total ?? null,
          currency: session.currency ?? null,
          status: isPaid ? 'paid' : 'failed',
          payment_intent_id: paymentIntentIdOf(session),
          updated_at: new Date().toISOString(),
        });

        if (isPaid) {
          const price = getServerPrice(session.metadata?.price_key);
          const userId = userIdOf(session);

          if (price && price.accessDays !== null && userId) {
            const accessUntil = new Date(
              event.created * 1000 + price.accessDays * DAY_MS
            ).toISOString();

            await grantEntitlementForPayment(supabase, {
              userId,
              productKey: price.key,
              sourcePaymentId: session.id,
              accessUntil,
            });
          }
        }

        return { status: 'processed' };
      }

      case 'payment_intent.payment_failed': {
        const intent = event.data.object as Stripe.PaymentIntent;
        const session = await findSessionByPaymentIntent(intent.id);

        await upsertPayment(supabase, {
          id: session?.id ?? intent.id,
          user_id: session ? userIdOf(session) : null,
          price_key: session?.metadata?.price_key ?? null,
          amount: session?.amount_total ?? intent.amount ?? null,
          currency: session?.currency ?? intent.currency ?? null,
          status: 'failed',
          payment_intent_id: intent.id,
          updated_at: new Date().toISOString(),
        });
        return { status: 'processed' };
      }

      default:
        return { status: 'ignored' };
    }
  } catch (error) {
    await supabase.from(EVENTS_TABLE).delete().eq('id', event.id);
    throw error;
  }
}
