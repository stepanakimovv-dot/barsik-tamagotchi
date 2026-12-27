/**
 * Серверный каталог товаров для оплаты через ЮKassa.
 * Сумма и валюта живут только здесь: клиент передаёт ключ товара и не может
 * повлиять на сумму или валюту платежа.
 */

export const PRICE_KEYS = [
  'cat_premium_month',
  'course_frontend_self',
  'course_frontend_checked',
  'course_frontend_mentor',
  'donate_100',
  'donate_300',
  'donate_500',
  'test_item',
] as const;

export type PriceKey = (typeof PRICE_KEYS)[number];

export type ProductKind = 'premium' | 'course' | 'donation' | 'test';

export interface ServerPrice {
  key: PriceKey;
  name: string;
  description: string;
  /** Сумма в минорных единицах валюты (копейки для RUB). */
  amount: number;
  /** Код валюты ISO 4217 в нижнем регистре. */
  currency: string;
  /** Сколько дней действует доступ от оплаты; null — товар не даёт доступа. */
  accessDays: number | null;
  kind: ProductKind;
}

export const PRICES: Record<PriceKey, ServerPrice> = {
  cat_premium_month: {
    key: 'cat_premium_month',
    name: 'Котик-премиум на месяц',
    description: 'Доступ к расширенной галерее и 3D-тамагочи на 1 месяц',
    amount: 50000,
    currency: 'rub',
    accessDays: 30,
    kind: 'premium',
  },
  course_frontend_self: {
    key: 'course_frontend_self',
    name: 'Курс «Кот-фронтендер» — тариф «Сам»',
    description: '18 уроков, шаблоны и чат потока; доступ к материалам 6 месяцев',
    amount: 1990000,
    currency: 'rub',
    accessDays: 180,
    kind: 'course',
  },
  course_frontend_checked: {
    key: 'course_frontend_checked',
    name: 'Курс «Кот-фронтендер» — тариф «С проверкой»',
    description: 'Всё из тарифа «Сам» плюс проверка 6 домашних заданий и сертификат',
    amount: 2990000,
    currency: 'rub',
    accessDays: 180,
    kind: 'course',
  },
  course_frontend_mentor: {
    key: 'course_frontend_mentor',
    name: 'Курс «Кот-фронтендер» — тариф «С ментором»',
    description: 'Всё из тарифа «С проверкой» плюс 4 личные консультации и разбор портфолио',
    amount: 4990000,
    currency: 'rub',
    accessDays: 180,
    kind: 'course',
  },
  donate_100: {
    key: 'donate_100',
    name: 'Поддержка проекта — 100 ₽',
    description: 'Разовый донат на развитие Cat Program City',
    amount: 10000,
    currency: 'rub',
    accessDays: null,
    kind: 'donation',
  },
  donate_300: {
    key: 'donate_300',
    name: 'Поддержка проекта — 300 ₽',
    description: 'Разовый донат на развитие Cat Program City',
    amount: 30000,
    currency: 'rub',
    accessDays: null,
    kind: 'donation',
  },
  donate_500: {
    key: 'donate_500',
    name: 'Поддержка проекта — 500 ₽',
    description: 'Разовый донат на развитие Cat Program City',
    amount: 50000,
    currency: 'rub',
    accessDays: null,
    kind: 'donation',
  },
  test_item: {
    key: 'test_item',
    name: 'Тестовый платёж',
    description: 'Тестовый товар для проверки оплаты',
    amount: 1000,
    currency: 'rub',
    accessDays: null,
    kind: 'test',
  },
};

function assertServerPrice(price: ServerPrice): void {
  if (!Number.isInteger(price.amount) || price.amount <= 0) {
    throw new Error(`ЮKassa: некорректная сумма для товара «${price.key}»`);
  }
  if (!/^[a-z]{3}$/.test(price.currency)) {
    throw new Error(`ЮKassa: некорректная валюта для товара «${price.key}»`);
  }
  if (
    price.accessDays !== null &&
    (!Number.isInteger(price.accessDays) || price.accessDays <= 0)
  ) {
    throw new Error(`ЮKassa: некорректный срок доступа для товара «${price.key}»`);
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

/** Форматирует сумму в копейках для интерфейса: 50000 → «500 ₽». */
export function formatRub(kopecks: number): string {
  const negative = kopecks < 0;
  const absolute = Math.abs(kopecks);
  const rubles = Math.floor(absolute / 100);
  const remainder = absolute % 100;
  const rublesText = String(rubles).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const value = remainder === 0
    ? rublesText
    : `${rublesText},${String(remainder).padStart(2, '0')}`;
  return `${negative ? '-' : ''}${value} ₽`;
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
  const displayPrice =
    price.currency === 'rub'
      ? formatRub(price.amount)
      : `${(price.amount / 100).toFixed(2)} ${price.currency.toUpperCase()}`;
  return {
    name: price.name,
    price: displayPrice,
    accessDuration: price.accessDays === null ? null : formatDays(price.accessDays),
  };
}
