import type { Metadata } from 'next';
import Link from 'next/link';
import { PrevNextNav } from '@/components/site/PrevNextNav';

export const metadata: Metadata = {
  title: 'Блог — Cat Program City',
  description: 'Заметки о коде, обучении и жизни проекта Cat Program City.',
};

const SUBSECTIONS = [
  {
    title: 'Статьи для новичков',
    description: 'Простые объяснения тем, с которых удобно начать.',
  },
  {
    title: 'Разборы ошибок',
    description: 'Типичные грабли и способы их обойти.',
  },
  {
    title: 'Закулисье проекта',
    description: 'Как устроен Cat Program City и что происходит внутри.',
  },
  {
    title: 'Новости',
    description: 'Обновления сайта, материалов и планов.',
  },
];

export default function BlogPage() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-10 px-6 py-16">
      <header className="flex flex-col gap-4">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-gold-700">Раздел</p>
        <h1 className="font-display text-4xl font-bold tracking-tight text-stone-900 sm:text-5xl">
          Блог
        </h1>
        <p className="max-w-2xl text-lg leading-8 text-stone-600">
          Заметки о коде, обучении и жизни проекта. Здесь появятся статьи, разборы и новости — пока
          собираем каркас.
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

      <PrevNextNav currentKey="blog" />
    </main>
  );
}
