import type { Metadata } from 'next';
import Link from 'next/link';
import { Emblem } from '@/components/site/Emblem';
import { PrevNextNav } from '@/components/site/PrevNextNav';
import { WorldsShowcase } from '@/components/site/WorldsShowcase';

export const metadata: Metadata = {
  title: 'Наши миры — веб-разработка Пятнышко и Звёздочки',
  description:
    'Интерактивная веб-разработка студии Пятнышко и Звёздочки (Specki & Astra): крути 3D-планетную систему и открывай живые демо-проекты.',
};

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

        <WorldsShowcase />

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
