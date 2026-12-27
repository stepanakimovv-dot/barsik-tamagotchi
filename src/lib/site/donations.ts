export interface DonationLink {
  label: string;
  /** Пустая строка — ссылка ещё не готова; на /support показывается блок-заглушка. */
  url: string;
  note: string;
}

/**
 * Внешние ссылки для поддержки проекта.
 * Заполняйте url вручную; оплата через ЮKassa идёт через серверный каталог
 * src/lib/payments/prices.ts (товары donate_100 / donate_300 / donate_500).
 */
export const DONATIONS: readonly DonationLink[] = [
  {
    label: 'Boosty',
    url: '',
    note: 'Регулярная поддержка проекта',
  },
  {
    label: 'ЮMoney',
    url: '',
    note: 'Разовый донат',
  },
  {
    label: 'Перевод по СБП',
    url: '',
    note: 'Реквизиты появятся позже',
  },
];

/** Суммы разовых донатов через ЮKassa (ключи товаров: donate_<сумма>). */
export const DONATION_AMOUNTS = [100, 300, 500] as const;

export type DonationAmount = (typeof DONATION_AMOUNTS)[number];
