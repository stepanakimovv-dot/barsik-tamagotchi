export interface DonationLink {
  label: string;
  /** Пустая строка — ссылка ещё не готова; на /support показывается блок-заглушка. */
  url: string;
  note: string;
}

/**
 * Ссылки для поддержки проекта.
 * Заполняйте url вручную; никаких платёжных API и Stripe здесь нет.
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
