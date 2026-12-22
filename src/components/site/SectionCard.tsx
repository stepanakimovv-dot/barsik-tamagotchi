import Link from 'next/link';
import type { SiteSection } from '@/lib/site/sections';

/** Карточка раздела: золотая рамка, эмодзи, заголовок, описание и стрелка. */
export function SectionCard({ section }: { section: SiteSection }) {
  return (
    <Link
      href={section.href}
      className="group flex h-full flex-col gap-4 rounded-2xl border border-gold-300 bg-white p-6 text-stone-900 shadow-sm transition-all hover:-translate-y-0.5 hover:border-gold-500 hover:shadow-md"
    >
      <span
        className="flex h-12 w-12 items-center justify-center rounded-full text-2xl"
        style={{ backgroundColor: `${section.accent}1A` }}
        aria-hidden="true"
      >
        {section.emoji}
      </span>

      <span className="flex flex-col gap-2">
        <span className="font-display text-xl font-semibold text-stone-900">{section.title}</span>
        <span className="text-sm leading-6 text-stone-600">{section.description}</span>
      </span>

      <span className="mt-auto inline-flex items-center gap-2 text-sm font-semibold text-gold-700">
        Перейти
        <span aria-hidden="true" className="transition-transform group-hover:translate-x-1">
          →
        </span>
      </span>
    </Link>
  );
}
