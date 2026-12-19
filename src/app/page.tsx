'use client';

import { useState } from 'react';

export default function Home() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCheckout() {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/stripe/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ priceKey: 'test_item' }),
      });

      const data = (await response.json().catch(() => null)) as
        | { url?: unknown; error?: unknown }
        | null;
      const url = data?.url;

      if (!response.ok || typeof url !== 'string') {
        const message =
          data && typeof data.error === 'string'
            ? data.error
            : 'Не удалось создать сессию оплаты';
        throw new Error(message);
      }

      window.location.href = url;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Неизвестная ошибка');
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 p-8 text-center">
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
        Cat Program City
      </h1>

      <button
        type="button"
        onClick={handleCheckout}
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
