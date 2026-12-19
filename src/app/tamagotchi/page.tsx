import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Тамагочи Барсик — Cat Program City',
};

/**
 * Подзадача 3.1: каркас маршрута «Тамагочи».
 * 3D-сцена (Three.js) переносится в подзадаче 3.3 — сюда будет вставлен клиентский компонент
 * src/components/tamagotchi/Tamagotchi.tsx (динамический импорт, ssr: false).
 * Подзадача 3.4 добавит серверный гейтинг премиума (hasPremiumAccess).
 */
export default function TamagotchiPage() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Тамагочи Барсик</h1>
      <p className="max-w-md text-lg text-gray-600">
        3D-тамагочи: забота, игры, музыка и комната. Раздел в переносе (подзадача 3.3).
      </p>
    </main>
  );
}
