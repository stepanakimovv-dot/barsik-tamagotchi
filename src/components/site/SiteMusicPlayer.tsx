'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

const PLAY_EVENT = 'site-music-play';
const VOLUME_STEP = 0.1;
const DEFAULT_VOLUME = 0.7;

interface Track {
  src: string;
  title: string;
}

const TRACKS: readonly Track[] = [
  {
    src: '/music/prekrasnoe-daleko-kvashena.mp3',
    title: 'Прекрасное далёко',
  },
  {
    src: '/music/uletay-na-krylyakh-vetra-kvashena.mp3',
    title: 'Улетай на крыльях ветра',
  },
];

/**
 * Фоновый музыкальный плеер маркетинговых страниц.
 * Живёт в layout, поэтому музыка не прерывается при переходах между страницами.
 * Запуск первого трека — по событию `site-music-play` (клик по планете на главной).
 */
export function SiteMusicPlayer() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [trackIndex, setTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(DEFAULT_VOLUME);

  const currentTrack = TRACKS[trackIndex];

  const loadAndPlay = useCallback((index: number, autoplay: boolean) => {
    const audio = audioRef.current;
    const track = TRACKS[index];
    if (!audio || !track) return;

    audio.src = track.src;
    audio.load();
    if (autoplay) audio.play().catch(() => {});
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.src = TRACKS[0].src;
    audio.volume = volume;
    // Начальная инициализация; далее громкость обновляет эффект ниже.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const handlePlay = () => {
      setTrackIndex(0);
      loadAndPlay(0, true);
    };

    window.addEventListener(PLAY_EVENT, handlePlay);
    return () => window.removeEventListener(PLAY_EVENT, handlePlay);
  }, [loadAndPlay]);

  useEffect(() => {
    const audio = audioRef.current;
    if (audio) audio.volume = volume;
  }, [volume]);

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (audio.paused) {
      audio.play().catch(() => {});
    } else {
      audio.pause();
    }
  };

  const playNext = () => {
    const next = (trackIndex + 1) % TRACKS.length;
    setTrackIndex(next);
    loadAndPlay(next, true);
  };

  const handleEnded = () => {
    const next = (trackIndex + 1) % TRACKS.length;
    setTrackIndex(next);
    loadAndPlay(next, true);
  };

  const changeVolume = (delta: number) => {
    setVolume((current) => {
      const next = Math.round(Math.min(1, Math.max(0, current + delta)) * 10) / 10;
      return next;
    });
  };

  return (
    <>
      <audio
        ref={audioRef}
        preload="auto"
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={handleEnded}
      />
      <div className="fixed bottom-5 right-5 z-50 flex max-w-[calc(100vw-2.5rem)] items-center gap-1 rounded-full border border-gold-300 bg-warm-white/95 p-1.5 pl-3 shadow-sm backdrop-blur">
        <span
          className="hidden max-w-[170px] truncate text-xs font-medium text-stone-700 md:block"
          title={currentTrack.title}
        >
          {currentTrack.title}
        </span>
        <button
          type="button"
          onClick={togglePlay}
          aria-label={isPlaying ? 'Пауза' : 'Воспроизвести'}
          title={isPlaying ? 'Пауза' : 'Воспроизвести'}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-gold-600 text-white transition-colors hover:bg-gold-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500 focus-visible:ring-offset-2 focus-visible:ring-offset-warm-white"
        >
          {isPlaying ? (
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
              <rect x="6" y="5" width="4" height="14" rx="1" />
              <rect x="14" y="5" width="4" height="14" rx="1" />
            </svg>
          ) : (
            <svg aria-hidden="true" viewBox="0 0 24 24" className="ml-0.5 h-4 w-4" fill="currentColor">
              <path d="M8 5.5v13a1 1 0 0 0 1.53.85l10-6.5a1 1 0 0 0 0-1.7l-10-6.5A1 1 0 0 0 8 5.5Z" />
            </svg>
          )}
        </button>
        <button
          type="button"
          onClick={playNext}
          aria-label="Следующий трек"
          title="Следующий трек"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-gold-300 text-gold-700 transition-colors hover:bg-gold-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500 focus-visible:ring-offset-2 focus-visible:ring-offset-warm-white"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-4 w-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M5 5v14l9-7-9-7Z" fill="currentColor" stroke="none" />
            <path d="M19 5v14" />
          </svg>
        </button>

        <span className="ml-1 flex items-center gap-0.5" role="group" aria-label="Громкость">
          <button
            type="button"
            onClick={() => changeVolume(-VOLUME_STEP)}
            disabled={volume <= 0}
            aria-label="Уменьшить громкость"
            title="Уменьшить громкость"
            className="flex h-8 w-8 items-center justify-center rounded-full text-base font-semibold leading-none text-gold-700 transition-colors hover:bg-gold-100 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
          >
            −
          </button>
          <span
            className="w-7 text-center text-[11px] font-medium tabular-nums text-stone-600"
            aria-live="polite"
          >
            {Math.round(volume * 100)}%
          </span>
          <button
            type="button"
            onClick={() => changeVolume(VOLUME_STEP)}
            disabled={volume >= 1}
            aria-label="Увеличить громкость"
            title="Увеличить громкость"
            className="flex h-8 w-8 items-center justify-center rounded-full text-base font-semibold leading-none text-gold-700 transition-colors hover:bg-gold-100 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
          >
            +
          </button>
        </span>
      </div>
    </>
  );
}
