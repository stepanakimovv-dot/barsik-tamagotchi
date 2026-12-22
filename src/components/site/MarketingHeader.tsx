import Link from 'next/link';
import { SECTIONS } from '@/lib/site/sections';

/** Публичная шапка marketing-страниц: логотип, разделы, CTA на /free. */
export function MarketingHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-gold-200/70 bg-warm-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4">
        <Link href="/" className="font-display text-xl font-bold text-stone-900">
          Cat Program City
        </Link>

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
