'use client';

import { useCheckout } from '@/lib/stripe/checkout-client';
import { PRICES, getPriceDisplay } from '@/lib/stripe/prices';

/**
 * Заглушка для пользователей без премиум-доступа (подзадача 3.4).
 * Рендерится серверной страницей /tamagotchi, когда hasPremiumAccess() === false;
 * сцена и 3D-скрипты при этом не отправляются клиенту вообще.
 * CTA дергает тот же эндпоинт создания Checkout, что и главная страница.
 */
export function PremiumPaywall() {
  const premium = getPriceDisplay(PRICES.cat_premium_month);
  const { loading, error, doCheckout } = useCheckout(PRICES.cat_premium_month.key);

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 p-8 text-center">
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Премиум-доступ</h1>
      <p className="max-w-md text-lg text-gray-600">
        {premium.name}: забота о котике, мини-игра с клубком, магазин аксессуаров, музыка и интерьеры.
      </p>

      <button
        type="button"
        onClick={doCheckout}
        disabled={loading}
        className="rounded-xl bg-foreground px-10 py-4 text-lg font-semibold text-background transition-opacity hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading ? 'Обработка...' : `Оплатить ${premium.price} и открыть тамагочи`}
      </button>

      {error && (
        <p role="alert" className="max-w-md text-base font-medium text-red-600">
          {error}
        </p>
      )}

      <p className="max-w-md text-sm text-gray-500">
        Доступ на {premium.accessDuration}. После оплаты вернитесь на эту страницу — доступ откроется
        автоматически.
      </p>
    </main>
  );
}
