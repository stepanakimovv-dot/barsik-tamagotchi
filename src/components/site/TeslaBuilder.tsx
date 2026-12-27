'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Script from 'next/script';
import {
  BUILDER_LEVELS,
  BUILDER_SLOT_COUNT,
  INITIAL_BUILDER_PARTS,
  buildBuilderMechanism,
  checkBuilderAnswer,
  countBuilderGears,
  type BuilderResult,
  type MechanismConfig,
  type Part,
} from '@/lib/site/tesla';

type TeslaWindow = {
  __teslaInit?: () => void;
  __teslaSetLevel?: (config: MechanismConfig) => void;
  __teslaReveal?: () => void;
  __teslaSpark?: (options?: { success?: boolean }) => void;
  __teslaReset?: () => void;
  __teslaDestroy?: () => void;
};

const STORAGE_BEST = 'tesla_builder_best';
const STORAGE_PROGRESS = 'tesla_builder_progress';

function readStorageNumber(key: string): number | null {
  if (typeof window === 'undefined') return null;
  try {
    const value = Number(window.localStorage.getItem(key) ?? '');
    return Number.isFinite(value) && value >= 0 ? value : null;
  } catch {
    return null;
  }
}

function writeStorageNumber(key: string, value: number) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, String(value));
  } catch {
    // Приватный режим или переполнение — просто не сохраняем.
  }
}

function resultMessage(result: BuilderResult, requiredGears?: number): string {
  if (result === 'ok') return '✅ Сработало!';
  if (result === 'wrong_gear_count') {
    return `❌ Неверное количество шестерён: нужно ровно ${requiredGears ?? 0}.`;
  }
  return '❌ Выход крутится не в ту сторону — попробуй иначе.';
}

export function TeslaBuilder() {
  const [threeReady, setThreeReady] = useState(false);
  const [teslaReady, setTeslaReady] = useState(false);
  const [level, setLevel] = useState(0);
  const [parts, setParts] = useState<Part[]>([...INITIAL_BUILDER_PARTS]);
  const [result, setResult] = useState<BuilderResult | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [solved, setSolved] = useState(0);
  const [best, setBest] = useState(0);

  const current = BUILDER_LEVELS[level];
  const mechanism = useMemo(() => buildBuilderMechanism(parts), [parts]);
  const gearCount = countBuilderGears(parts);
  const isLastLevel = level + 1 >= BUILDER_LEVELS.length;

  useEffect(() => {
    const savedBest = readStorageNumber(STORAGE_BEST);
    if (savedBest !== null) setBest(savedBest);
    const savedProgress = readStorageNumber(STORAGE_PROGRESS);
    if (savedProgress !== null && savedProgress < BUILDER_LEVELS.length) {
      setLevel(savedProgress);
    }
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
    if (w.__teslaSetLevel) w.__teslaSetLevel(mechanism);
  }, [mechanism, teslaReady]);

  const resetScene = useCallback(() => {
    const w = window as unknown as TeslaWindow;
    w.__teslaReset?.();
  }, []);

  const toggle = useCallback(
    (i: number) => {
      if (result === 'ok') return;
      setResult(null);
      resetScene();
      setParts((prev) => {
        const next = [...prev];
        next[i] = next[i] === 'gear' ? 'belt' : 'gear';
        return next;
      });
    },
    [result, resetScene]
  );

  const run = useCallback(() => {
    const outcome = checkBuilderAnswer(current, parts);
    setResult(outcome);
    const w = window as unknown as TeslaWindow;
    w.__teslaReveal?.();
    w.__teslaSpark?.({ success: outcome === 'ok' });

    if (outcome === 'ok') {
      const nextSolved = solved + 1;
      setSolved(nextSolved);
      if (nextSolved > best) {
        setBest(nextSolved);
        writeStorageNumber(STORAGE_BEST, nextSolved);
      }
    }
  }, [best, current, parts, solved]);

  const next = useCallback(() => {
    const w = window as unknown as TeslaWindow;
    w.__teslaReset?.();
    const nextLevel = level + 1;
    setLevel(nextLevel);
    writeStorageNumber(STORAGE_PROGRESS, nextLevel);
    setParts([...INITIAL_BUILDER_PARTS]);
    setResult(null);
    setShowHint(false);
  }, [level]);

  const restart = useCallback(() => {
    const w = window as unknown as TeslaWindow;
    w.__teslaReset?.();
    setLevel(0);
    writeStorageNumber(STORAGE_PROGRESS, 0);
    setParts([...INITIAL_BUILDER_PARTS]);
    setResult(null);
    setShowHint(false);
    setSolved(0);
  }, []);

  return (
    <div className="flex flex-col gap-5">
      <Script src="/three/three.min.js" strategy="afterInteractive" onLoad={() => setThreeReady(true)} />
      {threeReady && (
        <Script src="/three/tesla.js" strategy="afterInteractive" onLoad={() => setTeslaReady(true)} />
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="font-semibold uppercase tracking-wide text-azure-200/70">
          Конструктор · уровень {level + 1} / {BUILDER_LEVELS.length} · {current.title}
        </span>
        <span className="text-gold-400">
          Пройдено: {solved} / {BUILDER_LEVELS.length}
          {best > 0 && <span className="text-azure-200/60"> · Рекорд: {best}</span>}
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
        {current.gears !== undefined && ` (ровно ${current.gears} ${gearWord(current.gears)})`}
      </h2>

      <div className="grid grid-cols-3 gap-3">
        {parts.map((part, i) => (
          <button
            key={i}
            type="button"
            onClick={() => toggle(i)}
            disabled={result === 'ok'}
            aria-pressed={part === 'gear'}
            className={`flex flex-col items-center gap-1 rounded-xl border px-3 py-4 text-sm font-semibold transition-all disabled:cursor-default disabled:opacity-70 ${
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

      {result === 'ok' ? (
        <div className="flex flex-col gap-3">
          <p className="text-center text-sm font-semibold text-gold-400" role="status">
            {resultMessage(result)}
          </p>
          <p className="mx-auto max-w-xl text-center text-sm text-azure-100/70">{current.explain}</p>
          <button
            type="button"
            onClick={isLastLevel ? restart : next}
            className="mx-auto rounded-full bg-gradient-to-r from-gold-300 via-gold-400 to-gold-500 px-6 py-3 text-base font-bold text-night-900 ring-1 ring-gold-600/30 transition-transform hover:scale-[1.03]"
          >
            {isLastLevel ? 'Начать заново →' : 'Следующий уровень →'}
          </button>
        </div>
      ) : (
        <>
          {result && (
            <div className="flex flex-col gap-3">
              <p className="text-center text-sm font-semibold text-red-300" role="alert">
                {resultMessage(result, current.gears)}
              </p>
              <button
                type="button"
                onClick={() => {
                  setResult(null);
                  resetScene();
                }}
                className="mx-auto rounded-full border border-azure-400/40 px-5 py-2 text-sm font-semibold text-azure-200 transition-colors hover:border-gold-400/60 hover:text-gold-200"
              >
                Попробовать снова
              </button>
            </div>
          )}

          {!result && (
            <div className="flex items-center justify-center gap-3">
              {showHint ? (
                <p className="max-w-xl text-center text-sm text-azure-100/70">{current.hint}</p>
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

          {!result && (
            <button
              type="button"
              onClick={run}
              className="mx-auto inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-gold-300 via-gold-400 to-gold-500 px-7 py-3 text-base font-bold text-night-900 ring-1 ring-gold-600/30 transition-transform hover:scale-[1.03]"
            >
              ▶ Запустить
            </button>
          )}
        </>
      )}

      <p className="text-center text-xs text-azure-200/50">
        В механизме сейчас: {gearCount} {gearWord(gearCount)} и {BUILDER_SLOT_COUNT - gearCount}{' '}
        {beltWord(BUILDER_SLOT_COUNT - gearCount)}.
      </p>
    </div>
  );
}

function gearWord(count: number): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return 'шестерня';
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'шестерни';
  return 'шестерён';
}

function beltWord(count: number): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return 'ремень';
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'ремня';
  return 'ремней';
}
