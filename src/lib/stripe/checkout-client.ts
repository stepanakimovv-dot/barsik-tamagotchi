'use client';

import { useState } from 'react';

/** Старт checkout-сессии Stripe — общая для главной и тамагочи. */
export function useCheckout() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function doCheckout() {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/stripe/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ priceKey: 'test_item' }),
      });

      const data = (await response.json().catch(() => null)) as {
        url?: unknown; error?: unknown;
      } | null;
      const url = data?.url;

      if (!response.ok || typeof url !== 'string') {
        const message = data && typeof data.error === 'string'
          ? data.error
          : 'Не удалось создать сессию оплаты';
        throw new Error(message);
      }

      window.location.href = url;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Неизвестная ошибка');
    } finally {
      setLoading(false);
    }
  }

  return { loading, error, doCheckout };
}