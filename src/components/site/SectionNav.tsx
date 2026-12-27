import { SECTIONS } from '@/lib/site/sections';
import { SectionCard } from './SectionCard';

/** Сетка из четырёх карточек разделов на главной (портал «Наши миры» — в шапке и hero). */
export function SectionNav() {
  return (
    <section id="sections" className="w-full scroll-mt-24">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-6 py-16">
        <div className="flex flex-col gap-2">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-gold-700">Разделы</p>
          <h2 className="font-display text-3xl font-semibold text-stone-900 sm:text-4xl">
            Куда отправимся?
          </h2>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {SECTIONS
            .filter((section) => section.key !== 'projects')
            .map((section) => (
              <SectionCard key={section.key} section={section} />
            ))}
        </div>
      </div>
    </section>
  );
}
