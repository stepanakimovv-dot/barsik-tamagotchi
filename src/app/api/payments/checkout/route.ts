import { NextResponse } from 'next/server';
import { getAuthenticatedUserId } from '@/lib/supabase/server';
import { getServerPrice } from '@/lib/payments/prices';
import {
  createYooKassaPayment,
  YooKassaApiError,
  YooKassaConfigError,
} from '@/lib/payments/yookassa';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/payments/checkout
 * Тело: { priceKey: string } — ключ товара из серверного каталога.
 * Ответ: { url: string } — ссылка на подтверждение платежа ЮKassa.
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
    const payment = await createYooKassaPayment({
      amountKopecks: price.amount,
      currency: price.currency,
      description: price.name,
      returnUrl: `${origin}/success`,
      metadata: {
        user_id: userId,
        price_key: price.key,
      },
    });

    const confirmationUrl = payment.confirmation?.confirmation_url;
    if (!confirmationUrl) {
      return NextResponse.json(
        { error: 'ЮKassa не вернула ссылку на оплату' },
        { status: 502 }
      );
    }

    return NextResponse.json({ url: confirmationUrl }, { status: 200 });
  } catch (error) {
    if (error instanceof YooKassaConfigError) {
      console.error('[payments/checkout]', error.message);
      return NextResponse.json(
        { error: 'Оплата временно недоступна' },
        { status: 503 }
      );
    }

    console.error(
      '[payments/checkout]',
      error instanceof YooKassaApiError
        ? `ЮKassa ${error.status}: ${error.message}`
        : error instanceof Error
          ? error.message
          : 'неизвестная ошибка'
    );
    return NextResponse.json({ error: 'Не удалось создать платёж' }, { status: 502 });
  }
}
