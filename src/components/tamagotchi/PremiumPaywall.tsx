'use client';

import { useState } from 'react';

/** Товар для оплаты — тот же, что на главной (src/app/page.tsx). */
const PRICE_KEY = 'test_item';

/**
 * Заглушка для пользователей без премиум-доступа (подзадача 3.4).
 * Рендерится серверной страницей /tamagotchi, когда hasPremiumAccess() === false;
 * сцена и 3D-скрипты при этом не отправляются клиенту вообще.
 * CTA дергает тот же эндпоинт создания Checkout, что и главная страница.
 */
export function PremiumPaywall() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCheckout() {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/stripe/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ priceKey: PRICE_KEY }),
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
    <main className="flex flex-1 flex-col items-center justify-center gap-6 p-8 text-center">
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Премиум-доступ</h1>
      <p className="max-w-md text-lg text-gray-600">
        3D-тамагочи Барсик доступен с премиум-доступом: забота о котике, мини-игра с клубком, магазин
        аксессуаров, музыка и интерьеры.
      </p>

      <button
        type="button"
        onClick={handleCheckout}
        disabled={loading}
        className="rounded-xl bg-foreground px-10 py-4 text-lg font-semibold text-background transition-opacity hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading ? 'Обработка...' : 'Оплатить 10$ и открыть тамагочи'}
      </button>

      {error && (
        <p role="alert" className="max-w-md text-base font-medium text-red-600">
          {error}
        </p>
      )}

      <p className="max-w-md text-sm text-gray-500">
        После оплаты вернитесь на эту страницу — доступ откроется автоматически.
      </p>
    </main>
  );
}
