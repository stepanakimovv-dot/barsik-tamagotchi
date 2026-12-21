'use client';

import { useCheckout } from '@/lib/stripe/checkout-client';

export default function Home() {
  const { loading, error, doCheckout } = useCheckout();

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-8 p-8 text-center">
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
        Cat Program City
      </h1>

      <button
        type="button"
        onClick={doCheckout}
        disabled={loading}
        className="rounded-xl bg-foreground px-10 py-4 text-lg font-semibold text-background transition-opacity hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading ? 'Обработка...' : 'Оплатить 10$'}
      </button>

      {error && (
        <p role="alert" className="max-w-md text-base font-medium text-red-600">
          {error}
        </p>
      )}
    </main>
  );
}
