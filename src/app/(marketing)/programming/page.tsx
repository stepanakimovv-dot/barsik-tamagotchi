import type { Metadata } from 'next';
import Link from 'next/link';
import { PrevNextNav } from '@/components/site/PrevNextNav';

export const metadata: Metadata = {
  title: 'Программирование — Cat Program City',
  description: 'Понятные уроки, практика и проекты по программированию для новичков.',
};

type Subsection = {
  title: string;
  description: string;
  href: string;
  badge?: string;
  external?: boolean;
};

const SUBSECTIONS: Subsection[] = [
  {
    title: '3D-тамагочи Барсик',
    description: 'Интерактивный 3D-питомец: покорми, поиграй и понаблюдай за настроением.',
    href: '/tamagotchi',
   
  },
  {
    title: 'Мастерская Теслы',
    description: '3D-головоломки с шестерёнками: предскажи, как сработает механизм.',
    href: '/tesla',
  },
  {
    title: 'Галерея котиков',
    description: 'Коллекция котиков и визуальных экспериментов проекта.',
    href: '/gallery',
    badge: 'Требуется вход',
  },
  {
    title: 'Проекты и код',
    description: 'Исходники и эксперименты проекта на GitHub.',
    href: 'https://github.com/stepanakimovv-dot/barsik-tamagotchi',
    external: true,
  },
  {
    title: 'Курс «Кот-фронтендер»',
    description: 'Frontend с нуля: 6 недель, 18 уроков, 3 тарифа и первый проект в портфолио.',
    href: '/programming/frontend',
  },
];

export default function ProgrammingPage() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-10 px-6 py-16">
      <header className="flex flex-col gap-4">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-gold-700">Раздел</p>
        <h1 className="font-display text-4xl font-bold tracking-tight text-stone-900 sm:text-5xl">
          Программирование
        </h1>
        <p className="max-w-2xl text-lg leading-8 text-stone-600">
          Понятные уроки, практика и проекты для новичков. Двигаемся маленькими шагами — от первой
          строки кода до собственного проекта.
        </p>
      </header>

      <section className="flex flex-col gap-6">
        <h2 className="font-display text-2xl font-semibold text-stone-900">Подразделы</h2>
        <div className="grid gap-5 sm:grid-cols-2">
          {SUBSECTIONS.map((item) => {
            const content = (
              <>
                <span className="flex items-start justify-between gap-3">
                  <span className="font-display text-xl font-semibold">{item.title}</span>
                  {item.badge && (
                    <span className="shrink-0 rounded-full bg-gold-100 px-3 py-1 text-xs font-semibold text-gold-700">
                      {item.badge}
                    </span>
                  )}
                </span>
                <span className="text-sm leading-6 text-stone-600">{item.description}</span>
              </>
            );

            const className =
              'group flex flex-col gap-2 rounded-2xl border border-gold-200 bg-white p-6 text-stone-900 transition-all hover:-translate-y-0.5 hover:border-gold-500 hover:shadow-sm';

            if (item.external) {
              return (
                <a
                  key={item.title}
                  href={item.href}
                  target="_blank"
                  rel="noreferrer"
                  className={className}
                >
                  {content}
                </a>
              );
            }

            return (
              <Link key={item.title} href={item.href} className={className}>
                {content}
              </Link>
            );
          })}
        </div>
      </section>

      <PrevNextNav currentKey="programming" />
    </main>
  );
}
