import type { Metadata } from 'next';
import Link from 'next/link';
import { Emblem } from '@/components/site/Emblem';
import { PrevNextNav } from '@/components/site/PrevNextNav';
import { SpacePlanets, type SpacePlanet } from '@/components/site/SpacePlanets';

export const metadata: Metadata = {
  title: 'Наши миры — веб-разработка Пятнышко и Звёздочки',
  description:
    'Интерактивная веб-разработка студии Пятнышко и Звёздочки (Specki & Astra): крути 3D-планетную систему и открывай живые демо-проекты.',
};

type Demo = {
  id: string;
  short: string;
  tag: string;
  title: string;
  description: string;
  href: string;
  color: string;
  accent: string;
};

const DEMOS: Demo[] = [
  {
    id: 'tea',
    short: 'Чайная студия',
    tag: 'Сайт-визитка',
    title: 'Чайная студия «Тихий лист»',
    description:
      'Каталог сортов чая с фильтром, калькулятор чайной церемонии и запись на дегустацию.',
    href: '/projects/tea-studio.html',
    color: '#6FBF73',
    accent: '#F6E7A8',
  },
  {
    id: 'yoga',
    short: 'Студия йоги',
    tag: 'Расписание',
    title: 'Студия йоги «Дыхание»',
    description: 'Расписание занятий по дням, выбор направления и подбор абонемента.',
    href: '/projects/yoga-studio.html',
    color: '#9B8CE0',
    accent: '#E6D6FF',
  },
  {
    id: 'farm',
    short: 'Экоферма',
    tag: 'Магазин',
    title: 'Экоферма «Росток»',
    description: 'Каталог свежей зелени с поиском, фильтрами и корзиной заказа.',
    href: '/projects/eco-farm.html',
    color: '#E0A458',
    accent: '#FFE8B0',
  },
  {
    id: 'calc',
    short: 'Калькулятор',
    tag: 'Инструмент',
    title: 'Калькулятор стоимости сайта',
    description: 'Прикинь бюджет и сроки своего будущего сайта за пару кликов.',
    href: '/projects/calculator.html',
    color: '#4FA9D8',
    accent: '#BFE9FF',
  },
];

const PLANETS: SpacePlanet[] = DEMOS.map(({ id, short, href, color, accent }) => ({
  id,
  name: short,
  href,
  color,
  accent,
}));

export default function ProjectsPage() {
  return (
    <main className="relative flex flex-1 flex-col overflow-hidden bg-night-900 text-stone-100">
      {/* Звёздная пыль и свечения на тёмном фоне. */}
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,_rgba(230,193,90,0.16),_transparent_55%)]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_82%_16%,_rgba(116,201,255,0.18),_transparent_45%)]"
        aria-hidden="true"
      />
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <span className="absolute left-[10%] top-[14%] h-1 w-1 rounded-full bg-azure-400/80" />
        <span className="absolute left-[20%] top-[58%] h-1.5 w-1.5 rounded-full bg-gold-400/70" />
        <span className="absolute left-[80%] top-[22%] h-1 w-1 rounded-full bg-azure-400/80" />
        <span className="absolute left-[90%] top-[60%] h-1 w-1 rounded-full bg-gold-400/70" />
        <span className="absolute left-[64%] top-[8%] h-1 w-1 rounded-full bg-azure-300/80" />
        <span className="absolute left-[42%] top-[84%] h-1.5 w-1.5 rounded-full bg-azure-400/60" />
      </div>

      <div className="relative mx-auto flex w-full max-w-6xl flex-1 flex-col gap-12 px-6 py-14">
        <header className="flex flex-col items-center gap-5 text-center">
          <Emblem size={72} className="drop-shadow-[0_0_22px_rgba(116,201,255,0.45)]" />
          <p className="text-sm font-semibold uppercase tracking-[0.3em] text-gold-400">
            Портал открыт · Пятнышко и Звёздочка
          </p>
          <h1 className="font-display text-4xl font-bold tracking-tight text-white sm:text-5xl">
            Наши миры
          </h1>
          <p className="max-w-2xl text-base leading-7 text-azure-100/85">
            Интерактивная веб-разработка Пятнышка и Звёздочки. Крути звёздную систему, наводи на
            планеты и открывай живые миры.
          </p>
        </header>

        <section className="flex flex-col gap-2">
          <SpacePlanets planets={PLANETS} />
          <p className="text-center text-xs text-azure-200/60">
            🖱️ тяни — вращать · наведи на планету — подсветится · клик — откроет мир
          </p>
        </section>

        <section className="grid gap-5 sm:grid-cols-2">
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
              <span className="relative text-sm leading-6 text-azure-100/75">
                {demo.description}
              </span>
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
        </section>

        <p className="text-center text-sm text-azure-100/60">
          Это живые демо-проекты студии Пятнышко и Звёздочки (Specki &amp; Astra) — каждый можно
          открыть и потыкать.{' '}
          <Link
            href="/about"
            className="font-semibold text-gold-400 underline decoration-gold-500/40 underline-offset-4 transition-colors hover:text-gold-300"
          >
            Подробнее о проекте
          </Link>
        </p>

        <PrevNextNav currentKey="projects" />
      </div>
    </main>
  );
}
