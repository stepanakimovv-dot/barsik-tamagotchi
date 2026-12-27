'use client';

import { useEffect, useState } from 'react';
import Script from 'next/script';

export type SpacePlanet = {
  id: string;
  name: string;
  href: string;
  color: string;
  accent: string;
};

type SpacePlanetsProps = {
  planets: SpacePlanet[];
};

/**
 * Интерактивная 3D-планетная система «Наши миры».
 *
 * Three.js (публичный `/three/three.min.js`) и сцена (`/three/space.js`) грузятся
 * по цепочке через next/script. Сцена инициализируется/чистится через
 * window.__spacePlanetsInit / __spacePlanetsDestroy, чтобы корректно работать
 * при SPA-переходах (возврат на страницу не создаёт дублей).
 */
export function SpacePlanets({ planets }: SpacePlanetsProps) {
  const [threeReady, setThreeReady] = useState(false);
  const [spaceReady, setSpaceReady] = useState(false);

  useEffect(() => {
    const win = window as unknown as {
      __spacePlanetsInit?: () => void;
      __spacePlanetsDestroy?: () => void;
    };

    if (win.__spacePlanetsInit) win.__spacePlanetsInit();

    return () => {
      if (win.__spacePlanetsDestroy) win.__spacePlanetsDestroy();
    };
  }, [spaceReady]);

  return (
    <div className="relative h-[440px] w-full select-none sm:h-[520px] lg:h-[560px]">
      <Script
        src="/three/three.min.js"
        strategy="afterInteractive"
        onLoad={() => setThreeReady(true)}
      />
      {threeReady && (
        <Script
          src="/three/space.js"
          strategy="afterInteractive"
          onLoad={() => setSpaceReady(true)}
        />
      )}

      <div
        id="space-planets"
        data-planets={JSON.stringify(planets)}
        className="absolute inset-0 touch-pan-y"
        role="img"
        aria-label="Интерактивная 3D-планетная система проектов: вращай и открывай миры"
      />

      {/* Фолбэк: если WebGL недоступен. */}
      <div className="space-fallback-hint absolute inset-0 items-center justify-center px-6 text-center text-sm text-azure-200/80">
        ✨ 3D-сцена недоступна в этом браузере — выбери проект в карточках ниже.
      </div>
    </div>
  );
}
