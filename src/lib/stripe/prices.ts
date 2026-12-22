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
  /** Сколько дней действует доступ от оплаты; null — товар не даёт доступа. */
  accessDays: number | null;
}

export const PRICES: Record<PriceKey, ServerPrice> = {
  cat_premium_month: {
    key: 'cat_premium_month',
    name: 'Котик-премиум на месяц',
    description: 'Доступ к расширенной галерее и 3D-тамагочи на 1 месяц',
    amount: 500,
    currency: 'usd',
    accessDays: 30,
  },
  test_item: {
    key: 'test_item',
    name: 'Test',
    description: 'Test item',
    amount: 1000,
    currency: 'usd',
    accessDays: null,
  },
};

function assertServerPrice(price: ServerPrice): void {
  if (!Number.isInteger(price.amount) || price.amount <= 0) {
    throw new Error(`Stripe: некорректная сумма для товара «${price.key}»`);
  }
  if (!/^[a-z]{3}$/.test(price.currency)) {
    throw new Error(`Stripe: некорректная валюта для товара «${price.key}»`);
  }
  if (
    price.accessDays !== null &&
    (!Number.isInteger(price.accessDays) || price.accessDays <= 0)
  ) {
    throw new Error(`Stripe: некорректный срок доступа для товара «${price.key}»`);
  }
}

for (const key of PRICE_KEYS) {
  assertServerPrice(PRICES[key]);
}

/**
 * Возвращает товар по ключу из запроса или null, если ключ неизвестен/некорректен.
 */
export function getServerPrice(value: unknown): ServerPrice | null {
  if (typeof value !== 'string') {
    return null;
  }
  if (!(PRICE_KEYS as readonly string[]).includes(value)) {
    return null;
  }
  return PRICES[value as PriceKey];
}

function formatDays(days: number): string {
  const mod10 = days % 10;
  const mod100 = days % 100;
  if (mod10 === 1 && mod100 !== 11) {
    return `${days} день`;
  }
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return `${days} дня`;
  }
  return `${days} дней`;
}

/**
 * Публичные данные товара для UI (название, цена, срок доступа).
 * Сумму для оплаты всё равно берёт только сервер из этого же каталога.
 */
export function getPriceDisplay(price: ServerPrice): {
  name: string;
  price: string;
  accessDuration: string | null;
} {
  const amount = price.amount / 100;
  const formattedAmount = Number.isInteger(amount) ? String(amount) : amount.toFixed(2);
  return {
    name: price.name,
    price:
      price.currency === 'usd'
        ? `${formattedAmount}$`
        : `${formattedAmount} ${price.currency.toUpperCase()}`,
    accessDuration: price.accessDays === null ? null : formatDays(price.accessDays),
  };
}
