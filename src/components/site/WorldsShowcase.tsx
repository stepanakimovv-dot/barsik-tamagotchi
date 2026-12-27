import { SpacePlanets } from './SpacePlanets';
import { DEMOS, PLANETS } from '@/lib/site/projects';

/**
 * Секция «Наши миры»: интерактивные 3D-планеты + карточки демо-проектов.
 * Переиспользуется на главной и на странице /projects.
 */
export function WorldsShowcase() {
  return (
    <div className="flex flex-col gap-5">
      <SpacePlanets planets={PLANETS} />
      <p className="text-center text-xs text-azure-200/60">
        🖱️ тяни — вращать · наведи на планету — подсветится · клик — откроет мир
      </p>

      <div className="grid gap-5 sm:grid-cols-2">
        {DEMOS.map((demo) => (
          <a
            key={demo.href}
            href={demo.href}
            className="group relative flex flex-col gap-3 overflow-hidden rounded-2xl border border-white/10 bg-night-800/70 p-6 text-stone-100 backdrop-blur transition-all hover:-translate-y-0.5 hover:border-gold-400/60 hover:bg-night-700/80"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full"
              style={{ background: `radial-gradient(circle, ${demo.accent}55, transparent 70%)` }}
            />
            <span
              className="relative w-fit rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wide"
              style={{ backgroundColor: `${demo.color}33`, color: demo.accent }}
            >
              {demo.tag}
            </span>
            <span className="relative font-display text-xl font-semibold text-white">
              {demo.title}
            </span>
            <span className="relative text-sm leading-6 text-azure-100/75">{demo.description}</span>
            <span className="relative mt-auto inline-flex w-fit items-center gap-2 self-start rounded-full bg-gradient-to-r from-gold-300 via-gold-400 to-gold-500 px-4 py-2 text-xs font-bold uppercase tracking-wide text-night-900 ring-1 ring-gold-600/30 transition-transform duration-200 group-hover:scale-[1.04]">
              Открыть мир
              <span
                aria-hidden="true"
                className="transition-transform duration-200 group-hover:translate-x-1"
              >
                →
              </span>
            </span>
          </a>
        ))}
      </div>
    </div>
  );
}
