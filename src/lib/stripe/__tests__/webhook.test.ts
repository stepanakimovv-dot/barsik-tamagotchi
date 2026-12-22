import { describe, it, expect, beforeEach, vi } from 'vitest';
import type Stripe from 'stripe';

const eventsInsert = vi.fn();
const eventsDeleteEq = vi.fn();
const paymentsUpsert = vi.fn();
const entitlementsUpsert = vi.fn();

const from = vi.fn((table: string) => {
  if (table === 'stripe_events') {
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

const mockAdminClient = { from };

vi.mock('@/lib/supabase/admin', () => ({
  getSupabaseAdminClient: vi.fn(() => mockAdminClient),
}));

vi.mock('@/lib/stripe/server', () => ({
  stripe: { checkout: { sessions: { list: vi.fn() } } },
}));

vi.mock('@/lib/supabase/server', () => ({
  createServerSupabaseClient: vi.fn(),
}));

import { handleStripeEvent } from '../webhook';

const USER_ID = 'user-1';
const SESSION_ID = 'cs_test_1';
const EVENT_CREATED = 1_767_000_000;
const DAY_MS = 24 * 60 * 60 * 1000;

function makeEvent({
  id = 'evt_1',
  priceKey = 'cat_premium_month',
  paymentStatus = 'paid',
}: {
  id?: string;
  priceKey?: string;
  paymentStatus?: string;
} = {}): Stripe.Event {
  return {
    id,
    type: 'checkout.session.completed',
    created: EVENT_CREATED,
    data: {
      object: {
        id: SESSION_ID,
        client_reference_id: USER_ID,
        metadata: { price_key: priceKey },
        payment_status: paymentStatus,
        amount_total: 500,
        currency: 'usd',
        payment_intent: 'pi_test_1',
      },
    },
  } as unknown as Stripe.Event;
}

describe('handleStripeEvent: entitlements', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    eventsInsert.mockResolvedValue({ error: null });
    eventsDeleteEq.mockResolvedValue({ error: null });
    paymentsUpsert.mockResolvedValue({ error: null });
    entitlementsUpsert.mockResolvedValue({ error: null });
  });

  it('выдаёт entitlement для оплаченного cat_premium_month на 30 дней', async () => {
    const result = await handleStripeEvent(makeEvent());

    expect(result).toEqual({ status: 'processed' });
    expect(paymentsUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        id: SESSION_ID,
        user_id: USER_ID,
        price_key: 'cat_premium_month',
        status: 'paid',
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
      source_payment_id: SESSION_ID,
    });
    expect(row.access_until).toBe(
      new Date(EVENT_CREATED * 1000 + 30 * DAY_MS).toISOString()
    );
    expect(options).toEqual({
      onConflict: 'source_payment_id,product_key',
      ignoreDuplicates: true,
    });
  });

  it('не выдаёт entitlement для test_item', async () => {
    const result = await handleStripeEvent(makeEvent({ priceKey: 'test_item' }));

    expect(result).toEqual({ status: 'processed' });
    expect(paymentsUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        id: SESSION_ID,
        price_key: 'test_item',
        status: 'paid',
      }),
      { onConflict: 'id' }
    );
    expect(entitlementsUpsert).not.toHaveBeenCalled();
  });

  it('не выдаёт entitlement для неоплаченного checkout', async () => {
    const result = await handleStripeEvent(makeEvent({ paymentStatus: 'unpaid' }));

    expect(result).toEqual({ status: 'processed' });
    expect(paymentsUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        id: SESSION_ID,
        price_key: 'cat_premium_month',
        status: 'failed',
      }),
      { onConflict: 'id' }
    );
    expect(entitlementsUpsert).not.toHaveBeenCalled();
  });

  it('повторный webhook не дублирует и не продлевает entitlement', async () => {
    eventsInsert
      .mockResolvedValueOnce({ error: null })
      .mockResolvedValueOnce({ error: { code: '23505' } });

    const event = makeEvent();
    await expect(handleStripeEvent(event)).resolves.toEqual({ status: 'processed' });
    await expect(handleStripeEvent(event)).resolves.toEqual({ status: 'duplicate' });

    expect(paymentsUpsert).toHaveBeenCalledTimes(1);
    expect(entitlementsUpsert).toHaveBeenCalledTimes(1);
  });
});
