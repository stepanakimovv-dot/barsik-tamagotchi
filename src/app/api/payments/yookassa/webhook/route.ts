import { NextResponse } from 'next/server';
import {
  handleYooKassaNotification,
  WebhookValidationError,
} from '@/lib/payments/webhook';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/payments/yookassa/webhook
 * Принимает уведомления ЮKassa. Подписи нет, поэтому тело — только повод узнать id платежа:
 * статус, сумма и metadata перепроверяются запросом к API ЮKassa в handleYooKassaNotification.
 */
export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: 'Некорректный JSON в уведомлении' }, { status: 400 });
  }

  try {
    const result = await handleYooKassaNotification(payload);
    return NextResponse.json({ received: true, status: result.status }, { status: 200 });
  } catch (error) {
    if (error instanceof WebhookValidationError) {
      console.warn('[yookassa/webhook] уведомление отклонено:', error.message);
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    console.error(
      '[yookassa/webhook]',
      error instanceof Error ? error.message : 'неизвестная ошибка'
    );
    return NextResponse.json({ error: 'Не удалось обработать уведомление' }, { status: 500 });
  }
}
