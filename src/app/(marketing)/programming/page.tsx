import type { Metadata } from 'next';
import Link from 'next/link';
import { PrevNextNav } from '@/components/site/PrevNextNav';

export const metadata: Metadata = {
  title: 'Программирование — Cat Program City',
  description: 'Понятные уроки, практика и проекты по программированию для новичков.',
};

const SUBSECTIONS = [
  {
    title: 'Frontend с нуля',
    description: 'HTML, CSS и JavaScript без предварительного опыта.',
  },
  {
    title: 'JavaScript и DOM',
    description: 'Оживляем страницы: события, элементы и простая логика.',
  },
  {
    title: 'Мини-проекты',
    description: 'Небольшие практики, чтобы закрепить каждую тему.',
  },
  {
    title: 'Тамагочи',
    description: '3D-питомец и интерактивные эксперименты — карточка скоро откроется.',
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
          {SUBSECTIONS.map((item) => (
            <Link
              key={item.title}
              href="#"
              className="group flex flex-col gap-2 rounded-2xl border border-gold-200 bg-white p-6 text-stone-900 transition-all hover:-translate-y-0.5 hover:border-gold-500 hover:shadow-sm"
            >
              <span className="flex items-start justify-between gap-3">
                <span className="font-display text-xl font-semibold">{item.title}</span>
                <span className="shrink-0 rounded-full bg-gold-100 px-3 py-1 text-xs font-semibold text-gold-700">
                  Скоро
                </span>
              </span>
              <span className="text-sm leading-6 text-stone-600">{item.description}</span>
            </Link>
          ))}
        </div>
      </section>

      <PrevNextNav currentKey="programming" />
    </main>
  );
}
