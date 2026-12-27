import type { Metadata } from 'next';
import Link from 'next/link';
import { Emblem } from '@/components/site/Emblem';
import { TeslaTabs } from '@/components/site/TeslaTabs';

export const metadata: Metadata = {
  title: 'Мастерская Теслы — Cat Program City',
  description:
    'Тренируй мысленное моделирование механизмов: 3D-головоломки с шестерёнками в духе Николы Теслы.',
};

export default function TeslaPage() {
  return (
    <main className="relative flex flex-1 flex-col overflow-hidden bg-night-900 text-stone-100">
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,_rgba(212,167,44,0.16),_transparent_55%)]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_82%_18%,_rgba(116,201,255,0.16),_transparent_45%)]"
        aria-hidden="true"
      />
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <span className="absolute left-[10%] top-[12%] h-1 w-1 rounded-full bg-gold-400/70" />
        <span className="absolute left-[22%] top-[62%] h-1.5 w-1.5 rounded-full bg-azure-400/60" />
        <span className="absolute left-[82%] top-[20%] h-1 w-1 rounded-full bg-gold-400/70" />
        <span className="absolute left-[90%] top-[66%] h-1 w-1 rounded-full bg-azure-400/60" />
      </div>

      <div className="relative mx-auto flex w-full max-w-3xl flex-1 flex-col gap-10 px-6 py-12">
        <header className="flex flex-col items-center gap-4 text-center">
          <Emblem size={64} className="drop-shadow-[0_0_20px_rgba(212,167,44,0.45)]" />
          <p className="text-sm font-semibold uppercase tracking-[0.3em] text-gold-400">
            Мастерская мышления
          </p>
          <h1 className="font-display text-4xl font-bold tracking-tight text-white sm:text-5xl">
            Мастерская Теслы
          </h1>
          <p className="max-w-xl text-base leading-7 text-azure-100/85">
            Тесла прогонял машины в голове до постройки. Предскажи, как сработает механизм, или собери
            свою передачу.
          </p>
        </header>

        <TeslaTabs />

        <p className="text-center text-sm text-azure-100/60">
          <Link
            href="/"
            className="font-semibold text-gold-400 underline decoration-gold-500/40 underline-offset-4 transition-colors hover:text-gold-300"
          >
            ← Вернуться на главную
          </Link>
        </p>
      </div>
    </main>
  );
}
