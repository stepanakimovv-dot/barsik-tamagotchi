import { NextResponse } from 'next/server';
import { getAuthenticatedUserId } from '@/lib/supabase/server';
import { getServerPrice } from '@/lib/stripe/prices';
import { stripe } from '@/lib/stripe/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/stripe/checkout
 * Тело: { priceKey: string } — ключ товара из серверного каталога.
 * Ответ: { url: string } — ссылка на Stripe Checkout.
 */
export async function POST(request: Request) {
  // Авторизация: cookie-сессия Supabase (@supabase/ssr) либо Authorization: Bearer.
  const userId = await getAuthenticatedUserId(request);
  if (!userId) {
    return NextResponse.json({ error: 'Требуется авторизация' }, { status: 401 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: 'Некорректный JSON в теле запроса' }, { status: 400 });
  }

  const priceKey =
    typeof payload === 'object' && payload !== null
      ? (payload as { priceKey?: unknown }).priceKey
      : undefined;

  const price = getServerPrice(priceKey);
  if (!price) {
    return NextResponse.json({ error: 'Неизвестный товар' }, { status: 400 });
  }

  const origin = new URL(request.url).origin;

  try {
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      client_reference_id: userId,
      metadata: { user_id: userId, price_key: price.key },
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: price.currency,
            unit_amount: price.amount,
            product_data: {
              name: price.name,
              description: price.description,
            },
          },
        },
      ],
      success_url: `${origin}/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/cancel`,
    });

    if (!session.url) {
      return NextResponse.json(
        { error: 'Stripe не вернул ссылку на оплату' },
        { status: 502 }
      );
    }

    return NextResponse.json({ url: session.url }, { status: 200 });
  } catch (error) {
    console.error(
      '[stripe/checkout]',
      error instanceof Error ? error.message : 'неизвестная ошибка'
    );
    return NextResponse.json({ error: 'Не удалось создать сессию оплаты' }, { status: 502 });
  }
}
