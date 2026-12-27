'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Script from 'next/script';

type Part = 'gear' | 'belt';

type Gear = {
  id: string;
  x: number;
  y: number;
  radius: number;
  teeth: number;
  spin: 1 | -1;
  speed: number;
  input?: boolean;
  output?: boolean;
};

type TeslaWindow = {
  __teslaInit?: () => void;
  __teslaSetLevel?: (config: { gears: Gear[]; belts?: { a: number; b: number }[] }) => void;
  __teslaReveal?: () => void;
  __teslaReset?: () => void;
  __teslaDestroy?: () => void;
};

type BuilderLevel = {
  id: number;
  goal: 'cw' | 'ccw';
  gears?: number;
  title: string;
};

const LEVELS: BuilderLevel[] = [
  { id: 1, goal: 'ccw', title: 'Против часовой' },
  { id: 2, goal: 'cw', title: 'По часовой' },
  { id: 3, goal: 'cw', gears: 2, title: 'Ровно 2 шестерни' },
];

const SLOT_X = [-2.1, 0, 2.1];

/** Строит конфиг механизма: мотор → 3 детали → выход. Направление: шестерня = реверс, ремень = сохраняет. */
function buildGears(parts: Part[]): Gear[] {
  const gears: Gear[] = [];
  let spin: 1 | -1 = 1; // мотор — по часовой

  gears.push({
    id: 'М',
    x: -4.2,
    y: 0,
    radius: 1.3,
    teeth: 14,
    spin: 1,
    speed: 1,
    input: true,
  });

  for (let i = 0; i < parts.length; i++) {
    const isGear = parts[i] === 'gear';
    if (isGear) spin = spin === 1 ? -1 : 1;
    gears.push({
      id: String(i + 1),
      x: SLOT_X[i],
      y: 0,
      radius: 1.3,
      teeth: isGear ? 14 : 0,
      spin,
      speed: 1,
    });
  }

  gears.push({
    id: 'В',
    x: 4.2,
    y: 0,
    radius: 1.3,
    teeth: 14,
    spin,
    speed: 1,
    output: true,
  });

  return gears;
}

/** Выход крутится по часовой, если число шестерней чётное (мотор — по часовой). */
function outputIsCw(parts: Part[]): boolean {
  return parts.filter((p) => p === 'gear').length % 2 === 0;
}

export function TeslaBuilder() {
  const [threeReady, setThreeReady] = useState(false);
  const [teslaReady, setTeslaReady] = useState(false);
  const [level, setLevel] = useState(0);
  const [parts, setParts] = useState<Part[]>(['gear', 'gear', 'gear']);
  const [result, setResult] = useState<'ok' | 'wrong' | null>(null);

  const current = LEVELS[level];
  const gears = useMemo(() => buildGears(parts), [parts]);

  useEffect(() => {
    const w = window as unknown as TeslaWindow;
    if (w.__teslaInit) w.__teslaInit();
    return () => {
      if (w.__teslaDestroy) w.__teslaDestroy();
    };
  }, [teslaReady]);

  useEffect(() => {
    const w = window as unknown as TeslaWindow;
    if (w.__teslaSetLevel) w.__teslaSetLevel({ gears });
  }, [gears, teslaReady]);

  const toggle = useCallback((i: number) => {
    setResult(null);
    setParts((prev) => {
      const next = [...prev];
      next[i] = next[i] === 'gear' ? 'belt' : 'gear';
      return next;
    });
  }, []);

  const run = useCallback(() => {
    const dirOk = outputIsCw(parts) === (current.goal === 'cw');
    const gearOk =
      current.gears === undefined ||
      parts.filter((p) => p === 'gear').length === current.gears;
    setResult(dirOk && gearOk ? 'ok' : 'wrong');
    (window as unknown as TeslaWindow).__teslaReveal?.();
  }, [parts, current]);

  const next = useCallback(() => {
    setLevel(level + 1 >= LEVELS.length ? 0 : level + 1);
    setParts(['gear', 'gear', 'gear']);
    setResult(null);
  }, [level]);

  return (
    <div className="flex flex-col gap-5">
      <Script src="/three/three.min.js" strategy="afterInteractive" onLoad={() => setThreeReady(true)} />
      {threeReady && (
        <Script src="/three/tesla.js" strategy="afterInteractive" onLoad={() => setTeslaReady(true)} />
      )}

      <div className="flex items-center justify-between text-sm">
        <span className="font-semibold uppercase tracking-wide text-azure-200/70">
          Конструктор · уровень {level + 1} / {LEVELS.length}
        </span>
      </div>

      <div className="relative h-[380px] w-full select-none overflow-hidden rounded-2xl border border-white/10 bg-night-800/60 sm:h-[440px]">
        <div
          id="tesla-scene"
          className="absolute inset-0"
          role="img"
          aria-label="Конструктор механизма: мотор, детали и выход"
        />
        <div className="space-fallback-hint absolute inset-0 items-center justify-center px-6 text-center text-sm text-azure-200/80">
          ✨ 3D-сцена недоступна в этом браузере.
        </div>
      </div>

      <h2 className="text-center font-display text-xl font-semibold text-white sm:text-2xl">
        Собери передачу так, чтобы выход крутился{' '}
        <span className="text-gold-400">
          {current.goal === 'cw' ? 'по часовой' : 'против часовой'}
        </span>
        {current.gears !== undefined && ` (ровно ${current.gears} шестерни)`}
      </h2>

      <div className="grid grid-cols-3 gap-3">
        {parts.map((part, i) => (
          <button
            key={i}
            type="button"
            onClick={() => toggle(i)}
            className={`flex flex-col items-center gap-1 rounded-xl border px-3 py-4 text-sm font-semibold transition-all ${
              part === 'gear'
                ? 'border-gold-400/60 bg-gold-400/10 text-gold-200 hover:bg-gold-400/20'
                : 'border-azure-400/50 bg-azure-400/10 text-azure-200 hover:bg-azure-400/20'
            }`}
          >
            <span className="text-2xl">{part === 'gear' ? '⚙️' : '🔗'}</span>
            <span>Слот {i + 1}</span>
            <span className="text-xs opacity-80">{part === 'gear' ? 'Шестерня' : 'Ремень'}</span>
          </button>
        ))}
      </div>

      <p className="text-center text-xs text-azure-200/60">
        ⚙️ шестерня меняет направление · 🔗 ремень сохраняет · нажми на слот, чтобы сменить деталь
      </p>

      {result ? (
        <div className="flex flex-col gap-3">
          <p className={`text-center text-sm font-semibold ${result === 'ok' ? 'text-gold-400' : 'text-red-300'}`}>
            {result === 'ok' ? '✅ Сработало!' : '❌ Выход крутится не в ту сторону — попробуй иначе.'}
          </p>
          <button
            type="button"
            onClick={next}
            className="mx-auto rounded-full bg-gradient-to-r from-gold-300 via-gold-400 to-gold-500 px-6 py-3 text-base font-bold text-night-900 ring-1 ring-gold-600/30 transition-transform hover:scale-[1.03]"
          >
            {level + 1 >= LEVELS.length ? 'Начать заново →' : 'Следующий уровень →'}
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={run}
          className="mx-auto inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-gold-300 via-gold-400 to-gold-500 px-7 py-3 text-base font-bold text-night-900 ring-1 ring-gold-600/30 transition-transform hover:scale-[1.03]"
        >
          ▶ Запустить
        </button>
      )}
    </div>
  );
}
