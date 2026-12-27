import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { YooKassaPayment } from '@/lib/payments/yookassa';

const mocks = vi.hoisted(() => {
  const eventsInsert = vi.fn();
  const eventsDeleteEq = vi.fn();
  const paymentsUpsert = vi.fn();
  const entitlementsUpsert = vi.fn();
  const fetchYooKassaPayment = vi.fn();

  const from = vi.fn((table: string) => {
    if (table === 'payment_events') {
      return { insert: eventsInsert, delete: () => ({ eq: eventsDeleteEq }) };
    }
    if (table === 'payments') {
      return { upsert: paymentsUpsert };
    }
    if (table === 'entitlements') {
      return { upsert: entitlementsUpsert };
    }
    throw new Error(`Unexpected table: ${table}`);
  });

  return {
    eventsInsert,
    eventsDeleteEq,
    paymentsUpsert,
    entitlementsUpsert,
    fetchYooKassaPayment,
    mockAdminClient: { from },
  };
});

const {
  eventsInsert,
  eventsDeleteEq,
  paymentsUpsert,
  entitlementsUpsert,
  fetchYooKassaPayment,
} = mocks;

vi.mock('@/lib/supabase/admin', () => ({
  getSupabaseAdminClient: vi.fn(() => mocks.mockAdminClient),
}));

vi.mock('@/lib/supabase/server', () => ({
  createServerSupabaseClient: vi.fn(),
}));

vi.mock('@/lib/payments/yookassa', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/payments/yookassa')>();
  return { ...actual, fetchYooKassaPayment: mocks.fetchYooKassaPayment };
});

import { handleYooKassaNotification, WebhookValidationError } from '@/lib/payments/webhook';

const USER_ID = 'user-1';
const PAYMENT_ID = 'yk_payment_1';
const CAPTURED_AT = '2026-12-28T10:00:00.000Z';
const DAY_MS = 24 * 60 * 60 * 1000;

function makePayment(overrides: Partial<YooKassaPayment> = {}): YooKassaPayment {
  return {
    id: PAYMENT_ID,
    status: 'succeeded',
    paid: true,
    amount: { value: '500.00', currency: 'RUB' },
    metadata: { user_id: USER_ID, price_key: 'cat_premium_month' },
    captured_at: CAPTURED_AT,
    ...overrides,
  };
}

function makeNotification(
  event: 'payment.succeeded' | 'payment.canceled' = 'payment.succeeded',
  paymentId = PAYMENT_ID
) {
  return {
    type: 'notification',
    event,
    object: {
      id: paymentId,
      status: event === 'payment.succeeded' ? 'succeeded' : 'canceled',
    },
  };
}

describe('handleYooKassaNotification: entitlements', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    eventsInsert.mockResolvedValue({ error: null });
    eventsDeleteEq.mockResolvedValue({ error: null });
    paymentsUpsert.mockResolvedValue({ error: null });
    entitlementsUpsert.mockResolvedValue({ error: null });
    fetchYooKassaPayment.mockResolvedValue(makePayment());
  });

  it('выдаёт entitlement для оплаченного cat_premium_month на 30 дней', async () => {
    const result = await handleYooKassaNotification(makeNotification());

    expect(result).toEqual({ status: 'processed' });
    expect(fetchYooKassaPayment).toHaveBeenCalledWith(PAYMENT_ID);
    expect(eventsInsert).toHaveBeenCalledWith(
      expect.objectContaining({
        id: `yookassa:payment.succeeded:${PAYMENT_ID}`,
        provider: 'yookassa',
        type: 'payment.succeeded',
        payment_id: PAYMENT_ID,
      })
    );
    expect(paymentsUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        id: PAYMENT_ID,
        user_id: USER_ID,
        price_key: 'cat_premium_month',
        amount: 50000,
        currency: 'rub',
        status: 'paid',
        provider: 'yookassa',
      }),
      { onConflict: 'id' }
    );

    expect(entitlementsUpsert).toHaveBeenCalledTimes(1);
    const [row, options] = entitlementsUpsert.mock.calls[0] as [
      Record<string, unknown>,
      { onConflict: string; ignoreDuplicates: boolean },
    ];

    expect(row).toMatchObject({
      user_id: USER_ID,
      product_key: 'cat_premium_month',
      status: 'active',
      source_payment_id: PAYMENT_ID,
    });
    expect(row.access_until).toBe(
      new Date(Date.parse(CAPTURED_AT) + 30 * DAY_MS).toISOString()
    );
    expect(options).toEqual({
      onConflict: 'source_payment_id,product_key',
      ignoreDuplicates: true,
    });
  });

  it('выдаёт entitlement для курса на 180 дней', async () => {
    fetchYooKassaPayment.mockResolvedValue(
      makePayment({
        amount: { value: '19900.00', currency: 'RUB' },
        metadata: { user_id: USER_ID, price_key: 'course_frontend_self' },
      })
    );

    const result = await handleYooKassaNotification(makeNotification());

    expect(result).toEqual({ status: 'processed' });
    expect(paymentsUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        price_key: 'course_frontend_self',
        amount: 1990000,
        status: 'paid',
      }),
      { onConflict: 'id' }
    );
    expect(entitlementsUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        user_id: USER_ID,
        product_key: 'course_frontend_self',
        source_payment_id: PAYMENT_ID,
        access_until: new Date(Date.parse(CAPTURED_AT) + 180 * DAY_MS).toISOString(),
      }),
      {
        onConflict: 'source_payment_id,product_key',
        ignoreDuplicates: true,
      }
    );
  });

  it('не выдаёт entitlement для доната donate_100', async () => {
    fetchYooKassaPayment.mockResolvedValue(
      makePayment({
        amount: { value: '100.00', currency: 'RUB' },
        metadata: { user_id: USER_ID, price_key: 'donate_100' },
      })
    );

    const result = await handleYooKassaNotification(makeNotification());

    expect(result).toEqual({ status: 'processed' });
    expect(paymentsUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        id: PAYMENT_ID,
        price_key: 'donate_100',
        amount: 10000,
        status: 'paid',
      }),
      { onConflict: 'id' }
    );
    expect(entitlementsUpsert).not.toHaveBeenCalled();
  });

  it('не выдаёт entitlement для test_item', async () => {
    fetchYooKassaPayment.mockResolvedValue(
      makePayment({
        amount: { value: '10.00', currency: 'RUB' },
        metadata: { user_id: USER_ID, price_key: 'test_item' },
      })
    );

    const result = await handleYooKassaNotification(makeNotification());

    expect(result).toEqual({ status: 'processed' });
    expect(paymentsUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        id: PAYMENT_ID,
        price_key: 'test_item',
        status: 'paid',
      }),
      { onConflict: 'id' }
    );
    expect(entitlementsUpsert).not.toHaveBeenCalled();
  });

  it('пишет failed для payment.canceled и не выдаёт доступ', async () => {
    fetchYooKassaPayment.mockResolvedValue(
      makePayment({ status: 'canceled', paid: false })
    );

    const result = await handleYooKassaNotification(makeNotification('payment.canceled'));

    expect(result).toEqual({ status: 'processed' });
    expect(paymentsUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        id: PAYMENT_ID,
        status: 'failed',
        provider: 'yookassa',
      }),
      { onConflict: 'id' }
    );
    expect(entitlementsUpsert).not.toHaveBeenCalled();
  });

  it('повторное уведомление не дублирует и не продлевает entitlement', async () => {
    eventsInsert
      .mockResolvedValueOnce({ error: null })
      .mockResolvedValueOnce({ error: { code: '23505' } });

    const notification = makeNotification();
    await expect(handleYooKassaNotification(notification)).resolves.toEqual({
      status: 'processed',
    });
    await expect(handleYooKassaNotification(notification)).resolves.toEqual({
      status: 'duplicate',
    });

    expect(paymentsUpsert).toHaveBeenCalledTimes(1);
    expect(entitlementsUpsert).toHaveBeenCalledTimes(1);
  });

  it('отклоняет платёж с суммой, не совпадающей с каталогом', async () => {
    fetchYooKassaPayment.mockResolvedValue(
      makePayment({ amount: { value: '999.00', currency: 'RUB' } })
    );

    await expect(handleYooKassaNotification(makeNotification())).rejects.toBeInstanceOf(
      WebhookValidationError
    );
    expect(eventsInsert).not.toHaveBeenCalled();
    expect(paymentsUpsert).not.toHaveBeenCalled();
    expect(entitlementsUpsert).not.toHaveBeenCalled();
  });

  it('отклоняет платёж с неизвестным товаром', async () => {
    fetchYooKassaPayment.mockResolvedValue(
      makePayment({
        metadata: { user_id: USER_ID, price_key: 'unknown_product' },
      })
    );

    await expect(handleYooKassaNotification(makeNotification())).rejects.toBeInstanceOf(
      WebhookValidationError
    );
    expect(eventsInsert).not.toHaveBeenCalled();
    expect(entitlementsUpsert).not.toHaveBeenCalled();
  });

  it('игнорирует неподдерживаемые события без запроса к ЮKassa', async () => {
    const result = await handleYooKassaNotification({
      type: 'notification',
      event: 'refund.succeeded',
      object: { id: PAYMENT_ID },
    });

    expect(result).toEqual({ status: 'ignored' });
    expect(fetchYooKassaPayment).not.toHaveBeenCalled();
  });

  it('отклоняет уведомление без id платежа', async () => {
    await expect(
      handleYooKassaNotification({ event: 'payment.succeeded', object: {} })
    ).rejects.toBeInstanceOf(WebhookValidationError);
    expect(fetchYooKassaPayment).not.toHaveBeenCalled();
  });

  it('снимает запись журнала, если запись платежа не удалась', async () => {
    paymentsUpsert.mockResolvedValue({ error: { message: 'db fail' } });

    await expect(handleYooKassaNotification(makeNotification())).rejects.toThrow(
      'Не удалось записать платёж'
    );
    expect(eventsDeleteEq).toHaveBeenCalledWith(
      'id',
      `yookassa:payment.succeeded:${PAYMENT_ID}`
    );
  });
});
