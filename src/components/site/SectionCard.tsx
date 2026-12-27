import Link from 'next/link';
import type { SiteSection } from '@/lib/site/sections';
import { SectionIcon } from './SectionIcon';

/** Карточка раздела: золотая рамка, иконка, заголовок, описание и действие. */
export function SectionCard({
  section,
  className = '',
}: {
  section: SiteSection;
  className?: string;
}) {
  const hasCta = Boolean(section.cta);

  return (
    <Link
      href={section.href}
      className={`group relative flex h-full flex-col gap-4 overflow-hidden rounded-2xl border bg-white p-6 text-stone-900 shadow-sm transition-all hover:-translate-y-0.5 ${
        hasCta
          ? 'border-gold-400 hover:border-gold-500 hover:shadow-[0_18px_44px_-16px_rgba(212,167,44,0.75)]'
          : 'border-gold-300 hover:border-gold-500 hover:shadow-[0_14px_34px_-16px_rgba(212,167,44,0.6)]'
      } ${className}`}
    >
      {hasCta && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-[radial-gradient(circle,_rgba(116,201,255,0.30),_transparent_70%)]"
        />
      )}

      <span
        className="relative flex h-12 w-12 items-center justify-center rounded-full text-gold-700 transition-colors group-hover:text-azure-600"
        style={{ backgroundColor: `${section.accent}1A` }}
        aria-hidden="true"
      >
        <SectionIcon section={section.key} className="h-6 w-6" />
      </span>

      <span className="relative flex flex-col gap-2">
        <span className="font-display text-xl font-semibold text-stone-900">{section.title}</span>
        <span className="text-sm leading-6 text-stone-600">{section.description}</span>
      </span>

      {hasCta ? (
        <span className="portal-glow relative mt-auto inline-flex w-fit items-center justify-center gap-2 self-start rounded-full bg-gradient-to-r from-gold-300 via-gold-400 to-gold-500 px-5 py-2.5 text-sm font-bold uppercase tracking-wide text-night-900 ring-1 ring-gold-600/30 transition-transform duration-200 group-hover:scale-[1.04]">
          {section.cta}
          <span aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-1">
            →
          </span>
        </span>
      ) : (
        <span className="relative mt-auto inline-flex items-center gap-2 text-sm font-semibold text-gold-700">
          Перейти
          <span aria-hidden="true" className="transition-transform group-hover:translate-x-1">
            →
          </span>
        </span>
      )}
    </Link>
  );
}
