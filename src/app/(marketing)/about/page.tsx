import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'О проекте — Cat Program City',
  description: 'Коротко о проекте Cat Program City.',
};

export default function AboutPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-6 py-16">
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-gold-700">О проекте</p>
      <h1 className="font-display text-4xl font-bold tracking-tight text-stone-900 sm:text-5xl">
        О проекте
      </h1>
      <div className="flex flex-col gap-4 text-base leading-7 text-stone-600">
        <p>
          Cat Program City — место, где учатся программировать, делятся заметками, рассказывают о
          путешествиях и собирают поддержку для новых идей.
        </p>
        <p>
          Эта страница — заглушка. Подробный рассказ о проекте, авторе и планах появится позже.
        </p>
      </div>
    </main>
  );
}
