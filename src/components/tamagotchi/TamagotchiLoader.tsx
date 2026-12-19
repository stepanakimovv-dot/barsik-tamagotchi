'use client';

import dynamic from 'next/dynamic';

/**
 * Загрузчик 3D-тамагочи: отключаем SSR для сцены (WebGL/скрипты работают только на клиенте),
 * компонент Tamagotchi монтируется исключительно в браузере.
 */
const Tamagotchi = dynamic(() => import('./Tamagotchi').then((m) => m.Tamagotchi), {
  ssr: false,
  loading: () => (
    <div className="flex flex-1 items-center justify-center p-8 text-center text-lg text-gray-600">
      Загрузка 3D-тамагочи…
    </div>
  ),
});

export function TamagotchiLoader({ userId }: { userId: string }) {
  return <Tamagotchi userId={userId} />;
}
