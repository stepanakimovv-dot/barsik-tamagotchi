import Link from 'next/link';
import { getPrevNextSection, type SectionKey } from '@/lib/site/sections';

/** Переходы между разделами по кругу в порядке SECTIONS. */
export function PrevNextNav({ currentKey }: { currentKey: SectionKey }) {
  const { prev, next } = getPrevNextSection(currentKey);

  return (
    <nav aria-label="Навигация по разделам" className="grid gap-4 sm:grid-cols-2">
      <Link
        href={prev.href}
        className="group flex flex-col gap-1 rounded-2xl border border-gold-200 bg-white p-5 text-stone-900 transition-colors hover:border-gold-500 hover:shadow-sm"
      >
        <span className="text-xs font-semibold uppercase tracking-wide text-gold-700">
          ← Назад
        </span>
        <span className="font-display text-lg font-semibold">{prev.title}</span>
      </Link>

      <Link
        href={next.href}
        className="group flex flex-col gap-1 rounded-2xl border border-gold-200 bg-white p-5 text-right text-stone-900 transition-colors hover:border-gold-500 hover:shadow-sm"
      >
        <span className="text-xs font-semibold uppercase tracking-wide text-gold-700">
          Далее →
        </span>
        <span className="font-display text-lg font-semibold">{next.title}</span>
      </Link>
    </nav>
  );
}
