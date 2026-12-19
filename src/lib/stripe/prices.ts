/**
 * Серверный каталог товаров для Stripe Checkout.
 * Сумма и валюта живут только здесь: клиент передаёт ключ товара, и не может
 * повлиять на сумму или валюту платежа.
 */

export const PRICE_KEYS = ['cat_premium_month', 'test_item'] as const;

export type PriceKey = (typeof PRICE_KEYS)[number];

export interface ServerPrice {
  key: PriceKey;
  name: string;
  description: string;
  /** Сумма в минорных единицах валюты (центы). */
  amount: number;
  /** Код валюты ISO 4217 в нижнем регистре — как ожидает Stripe. */
  currency: string;
}

export const PRICES: Record<PriceKey, ServerPrice> = {
  cat_premium_month: {
    key: 'cat_premium_month',
    name: 'Котик-премиум на месяц',
    description: 'Доступ к расширенной галерее и 3D-тамагочи на 1 месяц',
    amount: 500,
    currency: 'usd',
  },
  test_item: {
    key: 'test_item',
    name: 'Test',
    description: 'Test item',
    amount: 1000,
    currency: 'usd',
  },
};

function assertServerPrice(price: ServerPrice): void {
  if (!Number.isInteger(price.amount) || price.amount <= 0) {
    throw new Error(`Stripe: некорректная сумма для товара «${price.key}»`);
  }
  if (!/^[a-z]{3}$/.test(price.currency)) {
    throw new Error(`Stripe: некорректная валюта для товара «${price.key}»`);
  }
}

for (const key of PRICE_KEYS) {
  assertServerPrice(PRICES[key]);
}

/** Возвращает товар по ключу из запроса или null, если ключ неизвестен/некорректен. */
export function getServerPrice(value: unknown): ServerPrice | null {
  if (typeof value !== 'string') {
    return null;
  }
  if (!(PRICE_KEYS as readonly string[]).includes(value)) {
    return null;
  }
  return PRICES[value as PriceKey];
}
