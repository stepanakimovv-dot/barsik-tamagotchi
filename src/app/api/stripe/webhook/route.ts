import { NextResponse } from 'next/server';
import type Stripe from 'stripe';
import { stripe } from '@/lib/stripe/server';
import { handleStripeEvent } from '@/lib/stripe/webhook';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/stripe/webhook
 * Принимает события Stripe: подпись проверяется по STRIPE_WEBHOOK_SECRET,
 * идемпотентность — по event.id (журнал stripe_events), статус пишется в payments.
 */
export async function POST(request: Request) {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    console.error('[stripe/webhook] не задан STRIPE_WEBHOOK_SECRET в .env.local');
    return NextResponse.json({ error: 'Webhook не настроен' }, { status: 500 });
  }

  const signature = request.headers.get('stripe-signature');
  if (!signature) {
    return NextResponse.json({ error: 'Нет заголовка Stripe-Signature' }, { status: 400 });
  }

  const rawBody = await request.text();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch {
    return NextResponse.json({ error: 'Подпись не прошла проверку' }, { status: 400 });
  }

  try {
    const result = await handleStripeEvent(event);
    return NextResponse.json({ received: true, status: result.status }, { status: 200 });
  } catch (error) {
    console.error(
      '[stripe/webhook]',
      error instanceof Error ? error.message : 'неизвестная ошибка'
    );
    return NextResponse.json({ error: 'Не удалось обработать событие' }, { status: 500 });
  }
}
