import type { SupabaseClient } from '@supabase/supabase-js';
import { getServerPrice, type ServerPrice } from '@/lib/payments/prices';
import {
  amountValueToKopecks,
  fetchYooKassaPayment,
  type YooKassaPayment,
} from '@/lib/payments/yookassa';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import { grantEntitlementForPayment } from '@/lib/supabase/entitlements';

/** Журнал событий: PK id = составной ключ события, повторная вставка = дубликат. */
const EVENTS_TABLE = 'payment_events';
/** Платежи: PK id = id платежа ЮKassa. */
const PAYMENTS_TABLE = 'payments';
const PROVIDER = 'yookassa';
const UNIQUE_VIOLATION = '23505';
const DAY_MS = 24 * 60 * 60 * 1000;

type SupportedEvent = 'payment.succeeded' | 'payment.canceled';

export type HandleResult =
  | { status: 'processed' | 'duplicate' | 'ignored' }
  | { status: 'unconfigured' };

/** Уведомление не прошло проверку — роут отвечает 400. */
export class WebhookValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'WebhookValidationError';
  }
}

interface PaymentRow {
  id: string;
  user_id: string | null;
  price_key: string | null;
  amount: number | null;
  currency: string | null;
  status: 'paid' | 'failed';
  payment_intent_id: string | null;
  provider: 'yookassa';
  updated_at: string;
}

async function upsertPayment(
  supabase: SupabaseClient,
  row: PaymentRow
): Promise<void> {
  const { error } = await supabase.from(PAYMENTS_TABLE).upsert(row, { onConflict: 'id' });
  if (error) {
    throw new Error(`Не удалось записать платёж ${row.id}: ${error.message}`);
  }
}

/**
 * Проверяет платёж, полученный из API ЮKassa (а не из тела вебхука):
 * статус, владелец, товар каталога, сумму и валюту.
 */
function validatePayment(
  payment: YooKassaPayment,
  event: SupportedEvent,
  requestedPaymentId: string
): { price: ServerPrice; userId: string } {
  if (payment.id !== requestedPaymentId) {
    throw new WebhookValidationError('id платежа в ответе ЮKassa не совпал с уведомлением');
  }

  if (event === 'payment.succeeded') {
    if (payment.status !== 'succeeded' || payment.paid !== true) {
      throw new WebhookValidationError('Платёж не подтверждён ЮKassa');
    }
  } else if (payment.status !== 'canceled') {
    throw new WebhookValidationError('Платёж не отменён в ЮKassa');
  }

  const metadata = payment.metadata;
  const userId = metadata?.user_id;
  if (typeof userId !== 'string' || !userId) {
    throw new WebhookValidationError('В платеже нет user_id');
  }

  const price = getServerPrice(metadata?.price_key);
  if (!price) {
    throw new WebhookValidationError('Неизвестный товар в metadata.price_key');
  }

  const amountKopecks = amountValueToKopecks(payment.amount?.value);
  if (amountKopecks === null || amountKopecks !== price.amount) {
    throw new WebhookValidationError('Сумма платежа не совпадает с каталогом');
  }

  if (
    typeof payment.amount?.currency !== 'string' ||
    payment.amount.currency.toUpperCase() !== price.currency.toUpperCase()
  ) {
    throw new WebhookValidationError('Валюта платежа не совпадает с каталогом');
  }

  return { price, userId };
}

/**
 * Обрабатывает уведомление ЮKassa. Тело уведомления не является доказательством оплаты:
 * платёж перезапрашивается через API, затем проверяется и идемпотентно записывается.
 * Ошибка обработки → исключение (роут отдаст 500, ЮKassa повторит доставку),
 * запись в журнале при этом снимается.
 */
export async function handleYooKassaNotification(notification: unknown): Promise<HandleResult> {
  if (!notification || typeof notification !== 'object') {
    throw new WebhookValidationError('Некорректное уведомление');
  }

  const record = notification as Record<string, unknown>;
  const event = record.event;
  if (typeof event !== 'string' || !event) {
    throw new WebhookValidationError('Не указан тип события');
  }

  if (event !== 'payment.succeeded' && event !== 'payment.canceled') {
    return { status: 'ignored' };
  }

  const object = record.object;
  const paymentId =
    object && typeof object === 'object'
      ? (object as { id?: unknown }).id
      : undefined;
  if (typeof paymentId !== 'string' || !paymentId) {
    throw new WebhookValidationError('Не указан id платежа');
  }

  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    console.warn(
      `[yookassa/webhook] Supabase не настроен (нужны NEXT_PUBLIC_SUPABASE_URL и SUPABASE_SERVICE_ROLE_KEY): событие ${event} для платежа ${paymentId} не записано`
    );
    return { status: 'unconfigured' };
  }

  // Сначала получаем платёж из API и проверяем его — телу уведомления не доверяем.
  const payment = await fetchYooKassaPayment(paymentId);
  const { price, userId } = validatePayment(payment, event, paymentId);

  const eventId = `${PROVIDER}:${event}:${payment.id}`;
  const { error: insertError } = await supabase.from(EVENTS_TABLE).insert({
    id: eventId,
    provider: PROVIDER,
    type: event,
    payment_id: payment.id,
    payload: notification,
  });

  if (insertError) {
    if (insertError.code === UNIQUE_VIOLATION) {
      return { status: 'duplicate' };
    }
    throw new Error(`Не удалось записать событие ${eventId}: ${insertError.message}`);
  }

  try {
    const paid = event === 'payment.succeeded';

    await upsertPayment(supabase, {
      id: payment.id,
      user_id: userId,
      price_key: price.key,
      amount: price.amount,
      currency: price.currency,
      status: paid ? 'paid' : 'failed',
      payment_intent_id: null,
      provider: 'yookassa',
      updated_at: new Date().toISOString(),
    });

    if (paid && price.accessDays !== null) {
      const capturedMs = payment.captured_at ? Date.parse(payment.captured_at) : NaN;
      const baseMs = Number.isFinite(capturedMs) ? capturedMs : Date.now();
      const accessUntil = new Date(baseMs + price.accessDays * DAY_MS).toISOString();

      await grantEntitlementForPayment(supabase, {
        userId,
        productKey: price.key,
        sourcePaymentId: payment.id,
        accessUntil,
      });
    }

    return { status: 'processed' };
  } catch (error) {
    await supabase.from(EVENTS_TABLE).delete().eq('id', eventId);
    throw error;
  }
}
