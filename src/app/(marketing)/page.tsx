import type { Metadata } from 'next';
import Link from 'next/link';
import { PlanetGate } from '@/components/site/PlanetGate';
import { SectionNav } from '@/components/site/SectionNav';
import { Emblem } from '@/components/site/Emblem';

export const metadata: Metadata = {
  title: 'Cat Program City — программирование, блог, путешествия и поддержка',
  description:
    'Cat Program City: понятные уроки программирования, заметки о проекте, путешествия и способы поддержать развитие.',
};

const TRUST_FACTS = [
  {
    title: 'Практика с первого урока',
    text: 'Не просто теория: сразу применяем знания в небольших задачах.',
  },
  {
    title: 'Понятные шаги без воды',
    text: 'Материалы собраны так, чтобы двигаться вперёд даже с нуля.',
  },
  {
    title: 'Проекты, которые можно показать',
    text: 'В конце пути — результат, которым не стыдно поделиться.',
  },
];

export default function MarketingHomePage() {
  return (
    <main className="flex flex-1 flex-col">
      <PlanetGate />

      <section className="relative overflow-hidden border-b border-gold-200/70">
        <div
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(230,193,90,0.28),_transparent_60%)]"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_82%_18%,_rgba(116,201,255,0.20),_transparent_45%)]"
          aria-hidden="true"
        />
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <span className="absolute left-[10%] top-[18%] h-1 w-1 rounded-full bg-azure-400/70" />
          <span className="absolute left-[22%] top-[68%] h-1.5 w-1.5 rounded-full bg-gold-400/60" />
          <span className="absolute left-[76%] top-[24%] h-1 w-1 rounded-full bg-azure-400/70" />
          <span className="absolute left-[88%] top-[62%] h-1 w-1 rounded-full bg-gold-400/60" />
          <span className="absolute left-[64%] top-[80%] h-1 w-1 rounded-full bg-azure-300/70" />
          <span className="absolute left-[34%] top-[30%] h-1 w-1 rounded-full bg-gold-300/70" />
        </div>
        <div className="relative mx-auto flex max-w-4xl flex-col items-center gap-6 px-6 py-24 text-center sm:py-32">
          <Emblem size={76} className="drop-shadow-[0_0_18px_rgba(116,201,255,0.35)]" />
          <p className="text-sm font-semibold uppercase tracking-[0.3em] text-gold-700">
            Specki &amp; Astra · Добро пожаловать
          </p>
          <h1 className="font-display text-4xl font-bold leading-tight tracking-tight text-stone-900 sm:text-6xl">
            Cat Program City
          </h1>
          <p className="max-w-2xl text-lg leading-8 text-stone-600 sm:text-xl">
            Учимся программировать, делимся заметками, путешествуем и растём вместе. Начни с
            бесплатного мини-курса или выбери раздел по душе.
          </p>

          <div className="flex flex-col items-center gap-3 pt-2 sm:flex-row">
            <Link
              href="/free"
              className="rounded-full bg-gold-600 px-7 py-3 text-base font-semibold text-white shadow-sm transition-colors hover:bg-gold-700"
            >
              Бесплатный мини-курс
            </Link>
            <a
              href="#sections"
              className="rounded-full border border-gold-500 px-7 py-3 text-base font-semibold text-stone-900 transition-colors hover:bg-gold-100"
            >
              Смотреть разделы
            </a>
            <Link
              href="/support"
              className="rounded-full px-7 py-3 text-base font-semibold text-gold-700 underline decoration-gold-300 underline-offset-4 transition-colors hover:text-stone-900"
            >
              Поддержать проект
            </Link>
          </div>

          <div className="flex flex-col items-center gap-1.5 pt-2">
            <Link
              href="/projects"
              className="portal-glow inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-gold-300 via-gold-400 to-gold-500 px-7 py-3 text-base font-bold text-night-900 ring-1 ring-gold-600/30 transition-transform hover:scale-[1.03]"
            >
              Открыть портал
              <span aria-hidden="true">→</span>
            </Link>
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-700">
              веб-разработка Пятнышко и Звёздочки
            </span>
          </div>
        </div>
      </section>

      <SectionNav />

      <section className="border-t border-gold-200/70 bg-white/60">
        <div className="mx-auto flex max-w-6xl flex-col gap-8 px-6 py-16">
          <div className="flex flex-col gap-2">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-gold-700">
              Почему здесь
            </p>
            <h2 className="font-display text-3xl font-semibold text-stone-900 sm:text-4xl">
              Спокойный путь к результату
            </h2>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {TRUST_FACTS.map((fact) => (
              <div
                key={fact.title}
                className="flex flex-col gap-2 rounded-2xl border border-gold-200 bg-warm-white p-6"
              >
                <h3 className="font-display text-xl font-semibold text-stone-900">{fact.title}</h3>
                <p className="text-sm leading-6 text-stone-600">{fact.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
