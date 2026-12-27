import { describe, it, expect } from 'vitest';
import {
  PRICES,
  PRICE_KEYS,
  formatRub,
  getPriceDisplay,
  getServerPrice,
} from '@/lib/payments/prices';
import { DONATION_AMOUNTS } from '@/lib/site/donations';
import { amountValueToKopecks, kopecksToAmountValue } from '@/lib/payments/yookassa';

describe('каталог цен ЮKassa', () => {
  it('все товары в рублях, суммы — целые положительные копейки', () => {
    for (const key of PRICE_KEYS) {
      const price = PRICES[key];
      expect(price.key).toBe(key);
      expect(price.currency).toBe('rub');
      expect(Number.isInteger(price.amount)).toBe(true);
      expect(price.amount).toBeGreaterThan(0);
    }
  });

  it('ключи донатов соответствуют суммам 100/300/500 ₽', () => {
    expect(DONATION_AMOUNTS).toEqual([100, 300, 500]);
    for (const rubles of DONATION_AMOUNTS) {
      const price = getServerPrice(`donate_${rubles}`);
      expect(price).not.toBeNull();
      expect(price?.kind).toBe('donation');
      expect(price?.amount).toBe(rubles * 100);
      expect(price?.accessDays).toBeNull();
    }
  });

  it('премиум и курсы дают доступ, тестовый товар — нет', () => {
    expect(getServerPrice('cat_premium_month')).toMatchObject({
      amount: 50000,
      accessDays: 30,
      kind: 'premium',
    });
    expect(getServerPrice('course_frontend_self')).toMatchObject({
      amount: 1990000,
      accessDays: 180,
      kind: 'course',
    });
    expect(getServerPrice('course_frontend_checked')?.amount).toBe(2990000);
    expect(getServerPrice('course_frontend_mentor')?.amount).toBe(4990000);
    expect(getServerPrice('test_item')).toMatchObject({
      amount: 1000,
      accessDays: null,
      kind: 'test',
    });
  });

  it('отклоняет неизвестные и нестроковые ключи', () => {
    expect(getServerPrice('unknown')).toBeNull();
    expect(getServerPrice('toString')).toBeNull();
    expect(getServerPrice(null)).toBeNull();
    expect(getServerPrice(100)).toBeNull();
  });

  it('форматирует рубли и выводит срок доступа', () => {
    expect(formatRub(50000)).toBe('500 ₽');
    expect(formatRub(1990000)).toBe('19 900 ₽');
    expect(formatRub(15050)).toBe('150,50 ₽');
    expect(getPriceDisplay(PRICES.cat_premium_month)).toEqual({
      name: PRICES.cat_premium_month.name,
      price: '500 ₽',
      accessDuration: '30 дней',
    });
  });

  it('конвертирует копейки в формат amount.value и обратно', () => {
    expect(kopecksToAmountValue(50000)).toBe('500.00');
    expect(kopecksToAmountValue(1)).toBe('0.01');
    expect(kopecksToAmountValue(1990000)).toBe('19900.00');
    expect(amountValueToKopecks('500.00')).toBe(50000);
    expect(amountValueToKopecks('10.5')).toBe(1050);
    expect(amountValueToKopecks('19900')).toBe(1990000);
    expect(amountValueToKopecks('abc')).toBeNull();
    expect(amountValueToKopecks(undefined)).toBeNull();
    expect(() => kopecksToAmountValue(0)).toThrow();
    expect(() => kopecksToAmountValue(10.5)).toThrow();
  });
});
