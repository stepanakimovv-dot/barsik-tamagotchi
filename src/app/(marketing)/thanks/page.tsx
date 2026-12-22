import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Спасибо, заявка принята — Cat Program City',
  description: 'Заявка на бесплатный мини-курс «Котик на JavaScript за 30 минут» принята.',
};

export default function ThanksPage() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 p-8 text-center">
      <h1 className="font-display text-4xl font-bold tracking-tight text-stone-900 sm:text-5xl">
        Спасибо, заявка принята
      </h1>
      <p className="max-w-md text-lg text-stone-600">
        Мы сохранили твой email и скоро пришлём материалы мини-курса «Котик на JavaScript за 30
        минут».
      </p>
      <Link
        href="/free"
        className="rounded-full bg-gold-600 px-8 py-3 text-base font-semibold text-white transition-colors hover:bg-gold-700"
      >
        Вернуться к мини-курсу
      </Link>
    </main>
  );
}
