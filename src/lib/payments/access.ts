import { amountValueToKopecks, fetchYooKassaPayment } from '@/lib/payments/yookassa';

export interface PaidPayment {
  id: string;
  userId: string | null;
  priceKey: string | null;
  /** Сумма в копейках. */
  amount: number | null;
  currency: string | null;
}

/**
 * Серверная проверка факта оплаты для страницы /success.
 * Значению payment_id из URL доверять нельзя, поэтому платёж запрашивается напрямую у ЮKassa
 * и подтверждается только при status === 'succeeded' и paid === true.
 * Возвращает null, если id пустой, платёж не найден, не оплачен или запрос не удался.
 */
export async function retrievePaidPayment(paymentId: string): Promise<PaidPayment | null> {
  if (!paymentId) {
    return null;
  }

  let payment;
  try {
    payment = await fetchYooKassaPayment(paymentId);
  } catch {
    return null;
  }

  if (payment.status !== 'succeeded' || payment.paid !== true) {
    return null;
  }

  const amount = amountValueToKopecks(payment.amount?.value);
  const currency =
    typeof payment.amount?.currency === 'string'
      ? payment.amount.currency.toLowerCase()
      : null;

  return {
    id: payment.id,
    userId: payment.metadata?.user_id ?? null,
    priceKey: payment.metadata?.price_key ?? null,
    amount,
    currency,
  };
}
