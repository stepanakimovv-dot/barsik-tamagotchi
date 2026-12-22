import { describe, expect, it } from 'vitest';
import { isPublicPath } from '../public-paths';

describe('isPublicPath', () => {
  it.each([
    '/',
    '/programming',
    '/programming/frontend',
    '/blog',
    '/travel',
    '/support',
    '/about',
    '/login',
    '/login/callback',
    '/register',
    '/success',
    '/cancel',
    '/api/stripe/webhook',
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
    '/tamagotchi',
    '/learn',
    '/learn/frontend',
    '/api/assets/lib/three.min.js',
    '/api/stripe/checkout',
    '/api/stripe/checkout/extra',
    '/sales',
    '/freelance',
    '/thanksgiving',
    '/legalize',
    '/api/leads-extra',
  ])('returns false for protected path %s', (pathname) => {
    expect(isPublicPath(pathname)).toBe(false);
  });
});
