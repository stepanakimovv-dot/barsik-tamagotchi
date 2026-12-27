'use client';

import { useCallback, useEffect, useState } from 'react';
import Script from 'next/script';

type Gear = {
  id: string;
  x: number;
  y: number;
  radius: number;
  teeth: number;
  spin: 1 | -1;
  speed: number;
  input?: boolean;
};

type TeslaLevel = {
  id: number;
  title: string;
  gears: Gear[];
  belts?: { a: number; b: number }[];
  question: string;
  answers: string[];
  correct: number;
  hint: string;
  explain: string;
};

type TeslaWindow = {
  __teslaInit?: () => void;
  __teslaSetLevel?: (config: { gears: Gear[]; belts?: { a: number; b: number }[] }) => void;
  __teslaReveal?: () => void;
  __teslaReset?: () => void;
  __teslaDestroy?: () => void;
};

const LETTERS = ['А', 'Б', 'В', 'Г', 'Д', 'Е'];

/** Цепочка из count сцепленных шестерёнок (А — вход, крутится по часовой). */
function chain(count: number): Gear[] {
  const radius = 1.45;
  const gears: Gear[] = [];
  for (let i = 0; i < count; i++) {
    gears.push({
      id: LETTERS[i],
      x: (i - (count - 1) / 2) * (radius * 2 + 0.12),
      y: 0,
      radius,
      teeth: 14,
      spin: i % 2 === 0 ? 1 : -1,
      speed: 1,
      input: i === 0,
    });
  }
  return gears;
}

const LEVELS: TeslaLevel[] = [
  {
    id: 1,
    title: 'Первая передача',
    gears: chain(2),
    question: 'Шестерёнка А крутится по часовой. Куда крутится Б?',
    answers: ['По часовой', 'Против часовой'],
    correct: 1,
    hint: 'Соседние шестерни, сцепленные зубьями, всегда крутятся в разные стороны.',
    explain: 'Сцепленные шестерни вращаются в противоположные стороны.',
  },
  {
    id: 2,
    title: 'Три шестерёнки',
    gears: chain(3),
    question: 'А крутится по часовой. Куда крутится В?',
    answers: ['По часовой', 'Против часовой'],
    correct: 0,
    hint: 'Направление меняется на каждом сцеплении: А→Б→В — два перехода.',
    explain: 'Два сцепления возвращают направление: В крутится так же, как А.',
  },
  {
    id: 3,
    title: 'Длинная цепь',
    gears: chain(4),
    question: 'А крутится по часовой. Куда крутится Г?',
    answers: ['По часовой', 'Против часовой'],
    correct: 1,
    hint: 'Нечётное число шестерёнок — последняя крутится наоборот.',
    explain: 'Три сцепления — нечётное число, поэтому Г крутится против часовой.',
  },
  {
    id: 4,
    title: 'Ременная передача',
    gears: [
      { id: 'А', x: -2.4, y: 0, radius: 1.5, teeth: 0, spin: 1, speed: 1, input: true },
      { id: 'Б', x: 2.4, y: 0, radius: 1.5, teeth: 0, spin: 1, speed: 1 },
    ],
    belts: [{ a: 0, b: 1 }],
    question: 'А и Б соединены ремнём. А крутится по часовой. Куда крутится Б?',
    answers: ['По часовой', 'Против часовой'],
    correct: 0,
    hint: 'Открытый ремень сохраняет направление (в отличие от зубчатого зацепления).',
    explain: 'Открытый ремень передаёт вращение в ту же сторону.',
  },
  {
    id: 5,
    title: 'Передаточное число',
    gears: [
      { id: 'А', x: -2.4, y: 0, radius: 2.2, teeth: 20, spin: 1, speed: 1, input: true },
      { id: 'Б', x: 1.0, y: 0, radius: 1.1, teeth: 10, spin: -1, speed: 2 },
    ],
    question: 'Большая А делает один оборот. Сколько оборотов сделает маленькая Б?',
    answers: ['Один оборот', 'Два оборота', 'Пол-оборота'],
    correct: 1,
    hint: 'Меньшая шестерня вращается быстрее — во столько раз, во сколько она меньше.',
    explain: 'А вдвое больше Б (2:1), поэтому Б делает 2 оборота.',
  },
  {
    id: 6,
    title: 'Подсчёт',
    gears: chain(4),
    question: 'А крутится по часовой. Сколько шестерёнок (кроме А) крутятся против часовой?',
    answers: ['Одна', 'Две', 'Три'],
    correct: 1,
    hint: 'Пройди по цепи: Б (против), В (по), Г (против).',
    explain: 'Против часовой крутятся Б и Г — две шестерёнки.',
  },
];

export function TeslaWorkshop() {
  const [threeReady, setThreeReady] = useState(false);
  const [teslaReady, setTeslaReady] = useState(false);
  const [level, setLevel] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [best, setBest] = useState(0);
  const [finished, setFinished] = useState(false);
  const [showHint, setShowHint] = useState(false);

  const current = LEVELS[level];
  const answered = selected !== null;
  const isCorrect = answered && selected === current.correct;

  useEffect(() => {
    if (typeof localStorage === 'undefined') return;
    setBest(Number(localStorage.getItem('tesla_best') || '0') || 0);
  }, []);

  useEffect(() => {
    const w = window as unknown as TeslaWindow;
    if (w.__teslaInit) w.__teslaInit();
    return () => {
      if (w.__teslaDestroy) w.__teslaDestroy();
    };
  }, [teslaReady]);

  useEffect(() => {
    const w = window as unknown as TeslaWindow;
    if (w.__teslaSetLevel) {
      w.__teslaSetLevel({ gears: LEVELS[level].gears, belts: LEVELS[level].belts });
    }
  }, [level, teslaReady]);

  const choose = useCallback(
    (i: number) => {
      if (selected !== null) return;
      setSelected(i);
      const ok = i === LEVELS[level].correct;
      setScore((s) => (ok ? s + 1 : s));
      setStreak((s) => (ok ? s + 1 : 0));
      (window as unknown as TeslaWindow).__teslaReveal?.();
    },
    [selected, level]
  );

  const next = useCallback(() => {
    if (level + 1 >= LEVELS.length) {
      setFinished(true);
      setBest((prev) => {
        const newBest = Math.max(prev, score);
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem('tesla_best', String(newBest));
        }
        return newBest;
      });
    } else {
      setLevel(level + 1);
      setSelected(null);
      setShowHint(false);
    }
  }, [level, score]);

  const restart = useCallback(() => {
    setLevel(0);
    setSelected(null);
    setScore(0);
    setStreak(0);
    setFinished(false);
    setShowHint(false);
  }, []);

  return (
    <div className="flex flex-col gap-5">
      <Script src="/three/three.min.js" strategy="afterInteractive" onLoad={() => setThreeReady(true)} />
      {threeReady && (
        <Script src="/three/tesla.js" strategy="afterInteractive" onLoad={() => setTeslaReady(true)} />
      )}

      <div className="flex items-center justify-between text-sm">
        <span className="font-semibold uppercase tracking-wide text-azure-200/70">
          Уровень {level + 1} / {LEVELS.length}
        </span>
        <span className="text-gold-400">
          Счёт: {score} · Серия: {streak}
          {best > 0 && <span className="text-azure-200/60"> · Рекорд: {best}</span>}
        </span>
      </div>

      <div className="relative h-[380px] w-full select-none overflow-hidden rounded-2xl border border-white/10 bg-night-800/60 sm:h-[440px]">
        <div
          id="tesla-scene"
          className="absolute inset-0"
          role="img"
          aria-label="3D-механизм из шестерёнок"
        />
        <div className="space-fallback-hint absolute inset-0 items-center justify-center px-6 text-center text-sm text-azure-200/80">
          ✨ 3D-сцена недоступна в этом браузере.
        </div>
      </div>

      {finished ? (
        <div className="flex flex-col items-center gap-4 rounded-2xl border border-gold-400/40 bg-night-800/70 p-8 text-center">
          <p className="text-sm font-semibold uppercase tracking-[0.3em] text-gold-400">
            Механизм собран
          </p>
          <h2 className="font-display text-3xl font-bold text-white">Мастерская пройдена!</h2>
          <p className="text-azure-100/80">
            Ты набрал {score} из {LEVELS.length}.{' '}
            {score === LEVELS.length ? 'Безупречно, как Тесла!' : 'Отличный разгон ума!'}
          </p>
          <button
            type="button"
            onClick={restart}
            className="rounded-full bg-gradient-to-r from-gold-300 via-gold-400 to-gold-500 px-6 py-3 text-base font-bold text-night-900 ring-1 ring-gold-600/30 transition-transform hover:scale-[1.03]"
          >
            Сыграть снова →
          </button>
        </div>
      ) : (
        <>
          <h2 className="text-center font-display text-xl font-semibold text-white sm:text-2xl">
            {current.question}
          </h2>

          <div className="grid gap-3 sm:grid-cols-2">
            {current.answers.map((a, i) => {
              const thisCorrect = answered && i === current.correct;
              const thisWrong = answered && i === selected && i !== current.correct;
              const dim = answered && i !== current.correct && i !== selected;
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => choose(i)}
                  disabled={answered}
                  className={`rounded-xl border px-4 py-3 text-left text-sm font-semibold transition-all ${
                    thisCorrect
                      ? 'border-gold-400 bg-gold-400/20 text-gold-200'
                      : thisWrong
                        ? 'border-red-400/60 bg-red-500/15 text-red-200'
                        : dim
                          ? 'border-white/10 bg-night-800/40 text-azure-100/40'
                          : 'border-white/15 bg-night-800/70 text-stone-100 hover:border-gold-400/60 hover:bg-night-700/80'
                  }`}
                >
                  {a}
                </button>
              );
            })}
          </div>

          {answered ? (
            <div className="flex flex-col gap-3">
              <p className={`text-center text-sm font-semibold ${isCorrect ? 'text-gold-400' : 'text-red-300'}`}>
                {isCorrect ? '✅ Верно!' : '❌ Мимо — смотри, как оно крутится на самом деле.'}
              </p>
              <p className="text-center text-sm text-azure-100/70">{current.explain}</p>
              <button
                type="button"
                onClick={next}
                className="mx-auto rounded-full bg-gradient-to-r from-gold-300 via-gold-400 to-gold-500 px-6 py-3 text-base font-bold text-night-900 ring-1 ring-gold-600/30 transition-transform hover:scale-[1.03]"
              >
                {level + 1 >= LEVELS.length ? 'Завершить →' : 'Дальше →'}
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-center gap-3">
              {showHint ? (
                <p className="max-w-md text-center text-sm text-azure-100/70">{current.hint}</p>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowHint(true)}
                  className="text-sm font-semibold text-azure-300 underline decoration-azure-500/40 underline-offset-4 transition-colors hover:text-azure-200"
                >
                  Подсказка
                </button>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
