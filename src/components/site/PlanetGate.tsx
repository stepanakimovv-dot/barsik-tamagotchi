'use client';

import Image from 'next/image';
import { useCallback, useEffect, useRef, useState } from 'react';

const TRANSITION_MS = 500;
const PLAY_EVENT = 'site-music-play';

/**
 * Полноэкранная заставка-оверлей на главной: картинка с кликабельной планетой.
 * Клик запускает фоновую музыку (через SiteMusicPlayer), плавно скрывает
 * оверлей и оставляет пользователя на главной. Показывается при каждом заходе
 * на главную; кнопка «Назад» и событие `planet-gate-open` возвращают заставку.
 */
export function PlanetGate() {
  const timerRef = useRef<number | null>(null);
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    setMounted(true);
    setVisible(true);
  }, []);

  useEffect(() => {
    const openGate = () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      setClosing(false);
      setVisible(true);
    };

    window.addEventListener('popstate', openGate);
    window.addEventListener('planet-gate-open', openGate);
    return () => {
      window.removeEventListener('popstate', openGate);
      window.removeEventListener('planet-gate-open', openGate);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!visible) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [visible]);

  const close = useCallback(() => {
    if (timerRef.current !== null || closing) return;

    window.dispatchEvent(new CustomEvent(PLAY_EVENT));
    window.history.pushState(
      { planetGate: 'closed' },
      '',
      window.location.pathname + window.location.search
    );

    const reducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reducedMotion) {
      setClosing(true);
      setVisible(false);
      return;
    }

    setClosing(true);
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      setVisible(false);
    }, TRANSITION_MS);
  }, [closing]);

  useEffect(() => {
    if (!visible) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [visible, close]);

  if (!mounted || !visible) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Вход на сайт"
      className={`fixed inset-0 z-[100] flex items-center justify-center overflow-hidden bg-warm-white transition-opacity duration-500 ease-out ${
        closing ? 'opacity-0' : 'opacity-100'
      }`}
    >
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,_rgba(230,193,90,0.26),_transparent_65%)]"
        aria-hidden="true"
      />

      <div
        className={`relative aspect-[638/400] w-full max-w-[min(100vw,calc(100vh*1.595))] overflow-hidden bg-warm-white shadow-[0_0_80px_-20px_rgba(184,134,11,0.55)] transition-all duration-500 ease-out ${
          closing ? 'scale-105' : 'scale-100'
        }`}
      >
        <Image
          src="/images/entry-planet.jpg"
          alt="Девушка держит планету на ладони — вход на сайт"
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />

        <button
          type="button"
          onClick={close}
          aria-label="Перейти к проекту"
          title="Перейти к проекту"
          className="group absolute left-[48.7%] top-[59.8%] aspect-square w-[24%] -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-full transition-transform duration-300 hover:scale-[1.04] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-gold-500 focus-visible:ring-offset-2 focus-visible:ring-offset-warm-white"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -inset-[5%] rounded-full border-2 border-gold-400/60 animate-pulse"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-full ring-4 ring-gold-300/80 animate-pulse"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-full bg-gold-300/10 transition-colors group-hover:bg-gold-300/20"
          />
        </button>
      </div>

      <button
        type="button"
        onClick={close}
        className="absolute bottom-5 left-1/2 z-10 -translate-x-1/2 rounded-full border border-gold-400 bg-warm-white/95 px-6 py-2.5 text-sm font-semibold text-gold-700 shadow-sm backdrop-blur transition-colors hover:bg-gold-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500 focus-visible:ring-offset-2 focus-visible:ring-offset-warm-white"
      >
        Войти на сайт
      </button>
    </div>
  );
}
