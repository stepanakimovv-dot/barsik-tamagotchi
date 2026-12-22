import type { Metadata } from 'next';
import { Suspense } from 'react';
import { LeadForm } from '@/components/leads/LeadForm';

export const metadata: Metadata = {
  title: 'Бесплатный мини-курс «Котик на JavaScript за 30 минут» — Cat Program City',
  description:
    'Три коротких урока: сделай интерактивного котика на HTML, CSS и JavaScript. Бесплатно, для новичков.',
};

export default function FreePage() {
  return (
    <main className="flex flex-1 flex-col items-center gap-10 px-6 py-12">
      <div className="flex max-w-2xl flex-col gap-4 text-center">
        <p className="text-sm font-semibold uppercase tracking-wide text-gold-700">
          Бесплатный мини-курс
        </p>
        <h1 className="font-display text-3xl font-bold tracking-tight text-stone-900 sm:text-4xl">
          Котик на JavaScript за 30 минут
        </h1>
        <p className="text-lg text-stone-600">
          Три коротких урока для тех, кто ещё не писал код. Сделаешь интерактивного котика,
          который мяукает по клику, и поймёшь, как устроены HTML, CSS и JavaScript.
        </p>
      </div>

      <div className="grid w-full max-w-4xl gap-8 md:grid-cols-2 md:items-start">
        <div className="flex flex-col gap-4 rounded-2xl border border-gold-200 p-6">
          <h2 className="font-display text-xl font-semibold text-stone-900">Что внутри</h2>
          <ul className="flex flex-col gap-3 text-stone-700">
            <li>
              <span className="font-medium">1. HTML-скелет котика.</span> Соберём страницу с
              головой, ушами и усами.
            </li>
            <li>
              <span className="font-medium">2. CSS-стиль.</span> Добавим цвет, форму и бантик.
            </li>
            <li>
              <span className="font-medium">3. JavaScript.</span> Научим котика реагировать на
              клик и издавать мяу.
            </li>
          </ul>
          <p className="text-sm text-stone-500">
            Нужен только браузер. Опыт в программировании не требуется.
          </p>
        </div>

        <div className="flex justify-center md:justify-start">
          <Suspense
            fallback={
              <div className="flex w-full max-w-md items-center justify-center rounded-2xl border border-gold-200 p-6 text-sm text-stone-500">
                Загрузка формы…
              </div>
            }
          >
            <LeadForm />
          </Suspense>
        </div>
      </div>
    </main>
  );
}
