'use client';

import { usePathname } from 'next/navigation';
import { SECTIONS } from '@/lib/site/sections';

const MARKETING_PATHS = [
  '/',
  '/free',
  '/thanks',
  '/legal',
  '/about',
  ...SECTIONS.map((section) => section.href),
];

function isMarketingPath(pathname: string): boolean {
  return MARKETING_PATHS.some(
    (prefix) => pathname === prefix || (prefix !== '/' && pathname.startsWith(`${prefix}/`))
  );
}

/**
 * Скрывает старую авторизационную шапку из root layout на публичных
 * marketing-страницах, где рендерится собственная MarketingHeader.
 */
export function SiteHeaderGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  if (isMarketingPath(pathname)) {
    return null;
  }

  return <>{children}</>;
}
