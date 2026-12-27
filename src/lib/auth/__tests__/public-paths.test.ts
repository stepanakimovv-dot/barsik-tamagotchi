import { describe, expect, it } from 'vitest';
import { isPublicPath } from '../public-paths';

describe('isPublicPath', () => {
  it.each([
    '/',
    '/projects',
    '/projects/tea-studio.html',
    '/tesla',
    '/programming',
    '/programming/frontend',
    '/blog',
    '/travel',
    '/support',
    '/about',
    '/tamagotchi',
    '/tamagotchi/',
    '/login',
    '/login/callback',
    '/register',
    '/success',
    '/cancel',
    '/api/payments/yookassa/webhook',
    '/api/auth/callback',
    '/free',
    '/free/',
    '/thanks',
    '/legal',
    '/legal/offer',
    '/legal/privacy',
    '/legal/refund',
    '/api/leads',
    '/api/leads/',
  ])('returns true for public path %s', (pathname) => {
    expect(isPublicPath(pathname)).toBe(true);
  });

  it.each([
    '/gallery',
    '/learn',
    '/learn/frontend',
    '/api/assets/lib/three.min.js',
    '/api/payments/checkout',
    '/api/payments/checkout/extra',
    '/tamagotchi-extra',
    '/sales',
    '/freelance',
    '/thanksgiving',
    '/legalize',
    '/api/leads-extra',
  ])('returns false for protected path %s', (pathname) => {
    expect(isPublicPath(pathname)).toBe(false);
  });
});
