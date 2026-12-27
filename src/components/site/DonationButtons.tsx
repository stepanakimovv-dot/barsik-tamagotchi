'use client';

import Link from 'next/link';
import { useCheckout } from '@/lib/payments/checkout-client';
import { PRICES, formatRub, type PriceKey } from '@/lib/payments/prices';
import { DONATION_AMOUNTS } from '@/lib/site/donations';

function DonationButton({ priceKey }: { priceKey: PriceKey }) {
  const price = PRICES[priceKey];
  const { loading, error, doCheckout } = useCheckout(priceKey);

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={doCheckout}
        disabled={loading}
        className="rounded-full bg-gold-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-gold-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading ? 'Переходим к оплате…' : `Поддержать на ${formatRub(price.amount)}`}
      </button>
      {error && (
        <p role="alert" className="max-w-xs text-sm font-medium text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

export function DonationButtons({ authenticated }: { authenticated: boolean }) {
  if (!authenticated) {
    return (
      <div className="flex flex-col gap-3 rounded-2xl border border-gold-200 bg-warm-white p-6">
        <p className="max-w-2xl text-base leading-7 text-stone-600">
          Оплата через ЮKassa доступна после входа в аккаунт — так платёж привязывается к вашему
          профилю.
        </p>
        <Link
          href="/login"
          className="inline-flex w-fit rounded-full bg-gold-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-gold-700"
        >
          Войти и поддержать
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start gap-3">
        {DONATION_AMOUNTS.map((amount) => (
          <DonationButton
            key={amount}
            priceKey={`donate_${amount}` as PriceKey}
          />
        ))}
      </div>
      <p className="text-sm leading-6 text-stone-500">
        Оплата проходит на защищённой странице ЮKassa. После оплаты вы вернётесь на страницу
        подтверждения.
      </p>
    </div>
  );
}
