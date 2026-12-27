'use client';

import { useState } from 'react';
import type { PriceKey } from '@/lib/payments/prices';

/** Старт оплаты через ЮKassa — общий для тамагочи и кнопок донатов. */
export function useCheckout(priceKey: PriceKey) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function doCheckout() {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/payments/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ priceKey }),
      });

      const data = (await response.json().catch(() => null)) as {
        url?: unknown; error?: unknown;
      } | null;
      const url = data?.url;

      if (!response.ok || typeof url !== 'string') {
        const message = data && typeof data.error === 'string'
          ? data.error
          : 'Не удалось создать платёж';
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
