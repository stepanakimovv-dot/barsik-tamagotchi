'use client';

import { useCheckout } from '@/lib/stripe/checkout-client';
import { PRICES, getPriceDisplay } from '@/lib/stripe/prices';

export default function Home() {
  const premium = getPriceDisplay(PRICES.cat_premium_month);
  const { loading, error, doCheckout } = useCheckout(PRICES.cat_premium_month.key);

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-8 p-8 text-center">
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
        Cat Program City
      </h1>

      <p className="max-w-md text-base text-gray-600">
        {premium.name} — доступ на {premium.accessDuration}
      </p>

      <button
        type="button"
        onClick={doCheckout}
        disabled={loading}
        className="rounded-xl bg-foreground px-10 py-4 text-lg font-semibold text-background transition-opacity hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading ? 'Обработка...' : `Оплатить ${premium.price}`}
      </button>

      {error && (
        <p role="alert" className="max-w-md text-base font-medium text-red-600">
          {error}
        </p>
      )}
    </main>
  );
}
