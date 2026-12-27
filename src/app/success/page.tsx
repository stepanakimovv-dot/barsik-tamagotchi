import Link from 'next/link';
import { retrievePaidPayment } from '@/lib/payments/access';
import { formatRub, getServerPrice } from '@/lib/payments/prices';
import { hasEntitlement } from '@/lib/supabase/entitlements';
import { getAuthenticatedUserId } from '@/lib/supabase/server';

/** Страница зависит от cookie-сессии и ответа API ЮKassa — статически кешировать нельзя. */
export const dynamic = 'force-dynamic';

interface SuccessPageProps {
  searchParams: {
    payment_id?: string | string[];
    paymentId?: string | string[];
    orderId?: string | string[];
  };
}

function firstParam(value: string | string[] | undefined): string | null {
  if (typeof value === 'string') {
    return value;
  }
  if (Array.isArray(value)) {
    return value[0] ?? null;
  }
  return null;
}

/** Сумма приходит из каталога/ЮKassa в копейках — переводим в читаемый вид. */
function formatAmount(amount: number | null, currency: string | null): string | null {
  if (amount === null) {
    return null;
  }
  if (!currency || currency.toLowerCase() === 'rub') {
    return formatRub(amount);
  }
  return `${(amount / 100).toFixed(2)} ${currency.toUpperCase()}`;
}

export default async function SuccessPage({ searchParams }: SuccessPageProps) {
  const paymentId =
    firstParam(searchParams.payment_id) ??
    firstParam(searchParams.paymentId) ??
    firstParam(searchParams.orderId);

  // payment_id из URL сам по себе ничего не доказывает: факт оплаты подтверждаем у ЮKassa.
  const paidPayment = paymentId ? await retrievePaidPayment(paymentId) : null;
  const userId = await getAuthenticatedUserId();

  // Дополнительно сверяем владельца платежа с текущим пользователем — чужой id не пройдёт.
  if (!paidPayment || !userId || paidPayment.userId !== userId) {
    const noPaymentId = paymentId === null;

    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-6 p-8 text-center">
        <h1 className="text-4xl font-bold tracking-tight text-red-600 sm:text-5xl">
          {noPaymentId ? 'Оплата обрабатывается' : 'Оплата не подтверждена'}
        </h1>
        <p className="max-w-md text-lg text-gray-600">
          {noPaymentId
            ? 'Если вы только что оплатили, подтверждение может занять несколько секунд. Обновите страницу позже — доступ откроется автоматически.'
            : 'Подтвердить оплату по этой ссылке не удалось. Если деньги списались, войдите в тот аккаунт, с которого оплачивали, и обновите страницу.'}
        </p>
        <Link
          href="/"
          className="rounded-xl bg-foreground px-8 py-3 text-base font-semibold text-background transition-opacity hover:opacity-80"
        >
          На главную
        </Link>
      </main>
    );
  }

  const price = getServerPrice(paidPayment.priceKey);
  const amount = formatAmount(paidPayment.amount, paidPayment.currency);
  const givesAccess = price !== null && price.accessDays !== null;
  const accessActive =
    givesAccess && paidPayment.priceKey
      ? await hasEntitlement(userId, paidPayment.priceKey)
      : false;
  const isDonation = price?.kind === 'donation';
  const isPositive = isDonation || !givesAccess || accessActive;

  let statusText: string;
  if (isDonation) {
    statusText = 'Спасибо за поддержку проекта!';
  } else if (givesAccess) {
    if (accessActive) {
      statusText =
        price?.kind === 'premium' ? 'Премиум-доступ активирован' : 'Доступ активирован';
    } else {
      statusText = 'Запись платежа ещё обрабатывается — обновите страницу через несколько секунд';
    }
  } else {
    statusText = 'Платёж прошёл';
  }

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 p-8 text-center">
      <h1 className="text-4xl font-bold tracking-tight text-green-600 sm:text-5xl">
        Оплата успешна
      </h1>
      <p className="text-lg text-gray-600">
        {isDonation ? 'Спасибо за поддержку Cat Program City' : 'Спасибо за покупку'}
      </p>

      <dl className="flex flex-col gap-1 text-base text-gray-700">
        <div>
          <dt className="inline font-medium">Товар: </dt>
          <dd className="inline">{price?.name ?? paidPayment.priceKey ?? 'Оплата'}</dd>
        </div>
        {amount && (
          <div>
            <dt className="inline font-medium">Сумма: </dt>
            <dd className="inline">{amount}</dd>
          </div>
        )}
        <div>
          <dt className="inline font-medium">Код платежа: </dt>
          <dd className="inline font-mono text-sm">{paidPayment.id}</dd>
        </div>
      </dl>

      <p
        className={
          isPositive
            ? 'text-base font-medium text-green-700'
            : 'text-base text-gray-500'
        }
      >
        {statusText}
      </p>

      <Link
        href="/"
        className="rounded-xl bg-foreground px-8 py-3 text-base font-semibold text-background transition-opacity hover:opacity-80"
      >
        На главную
      </Link>
    </main>
  );
}
