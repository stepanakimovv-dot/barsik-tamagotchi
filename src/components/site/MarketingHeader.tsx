'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { MouseEvent } from 'react';
import { SECTIONS } from '@/lib/site/sections';
import { Emblem } from '@/components/site/Emblem';

/** Публичная шапка marketing-страниц: логотип, разделы, CTA на /free. */
export function MarketingHeader() {
  const pathname = usePathname();
  const isHome = pathname === '/';

  const handleBackToStart = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!isHome) return;
    event.preventDefault();
    window.dispatchEvent(new CustomEvent('planet-gate-open'));
  };

  return (
    <header className="sticky top-0 z-40 border-b border-gold-200/70 bg-warm-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4">
        <div className="flex items-center gap-2">
          <Link
            href="/"
            onClick={handleBackToStart}
            aria-label="В начало"
            title="В начало"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-gold-300 text-lg leading-none text-gold-700 transition-colors hover:bg-gold-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500 focus-visible:ring-offset-2 focus-visible:ring-offset-warm-white"
          >
            ←
          </Link>
          <Link
            href="/"
            className="flex items-center gap-2 font-display text-xl font-bold text-stone-900"
          >
            <Emblem size={28} />
            <span>Cat Program City</span>
          </Link>
        </div>

        <nav
          aria-label="Разделы сайта"
          className="order-3 flex w-full flex-wrap items-center gap-x-5 gap-y-2 text-sm text-stone-600 md:order-2 md:w-auto"
        >
          {SECTIONS.map((section) => (
            <Link
              key={section.key}
              href={section.href}
              className="transition-colors hover:text-gold-700"
            >
              {section.title}
            </Link>
          ))}
        </nav>

        <Link
          href="/free"
          className="order-2 rounded-full bg-gold-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-gold-700 md:order-3"
        >
          Бесплатный мини-курс
        </Link>
      </div>
    </header>
  );
}
