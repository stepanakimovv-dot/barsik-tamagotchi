import Link from 'next/link';
import { retrievePaidSession } from '@/lib/stripe/access';
import { getServerPrice } from '@/lib/stripe/prices';
import { hasEntitlement } from '@/lib/supabase/entitlements';
import { getAuthenticatedUserId } from '@/lib/supabase/server';

/** Страница зависит от cookie-сессии и ответа Stripe API — статически кешировать нельзя. */
export const dynamic = 'force-dynamic';

interface SuccessPageProps {
  searchParams: { session_id?: string | string[] };
}

/** Сумма приходит из Stripe в минорных единицах (центы) — переводим в читаемый вид. */
function formatAmount(amount: number | null, currency: string | null): string | null {
  if (amount === null) {
    return null;
  }
  const value = (amount / 100).toFixed(2);
  return currency ? `${value} ${currency.toUpperCase()}` : value;
}

export default async function SuccessPage({ searchParams }: SuccessPageProps) {
  const rawSessionId = searchParams.session_id;
  const sessionId = typeof rawSessionId === 'string' ? rawSessionId : null;

  // session_id из URL сам по себе ничего не доказывает: факт оплаты подтверждаем у Stripe.
  const paidSession = sessionId ? await retrievePaidSession(sessionId) : null;
  const userId = await getAuthenticatedUserId();

  // Дополнительно сверяем владельца сессии с текущим пользователем — чужой session_id не пройдёт.
  const confirmed = paidSession !== null && userId !== null && paidSession.userId === userId;

  if (!confirmed) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-6 p-8 text-center">
        <h1 className="text-4xl font-bold tracking-tight text-red-600 sm:text-5xl">
          Оплата не подтверждена
        </h1>
        <p className="max-w-md text-lg text-gray-600">
          Подтвердить оплату по этой ссылке не удалось. Если деньги списались, войдите в тот аккаунт,
          с которого оплачивали, и обновите страницу.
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

  const price = getServerPrice(paidSession.priceKey);
  const amount = formatAmount(paidSession.amount, paidSession.currency);
  const premium = userId ? await hasEntitlement(userId, 'cat_premium_month') : false;

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 p-8 text-center">
      <h1 className="text-4xl font-bold tracking-tight text-green-600 sm:text-5xl">
        Оплата успешна
      </h1>
      <p className="text-lg text-gray-600">Спасибо за покупку</p>

      <dl className="flex flex-col gap-1 text-base text-gray-700">
        <div>
          <dt className="inline font-medium">Товар: </dt>
          <dd className="inline">{price?.name ?? paidSession.priceKey ?? 'Оплата'}</dd>
        </div>
        {amount && (
          <div>
            <dt className="inline font-medium">Сумма: </dt>
            <dd className="inline">{amount}</dd>
          </div>
        )}
        <div>
          <dt className="inline font-medium">Код платежа: </dt>
          <dd className="inline font-mono text-sm">{paidSession.id}</dd>
        </div>
      </dl>

      <p className={premium ? 'text-base font-medium text-green-700' : 'text-base text-gray-500'}>
        {premium
          ? 'Премиум-доступ активирован'
          : 'Запись платежа ещё обрабатывается — обновите страницу через несколько секунд'}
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

