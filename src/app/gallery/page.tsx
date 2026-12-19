import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Галерея котиков — Cat Program City',
};

/**
 * Подзадача 3.1: каркас маршрута «Галерея».
 * Наполнение (эмо-котик из index.html) переносится в подзадаче 3.2 — сюда будет вставлен
 * клиентский компонент src/components/emo-cat/EmoCat.tsx.
 */
export default function GalleryPage() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Галерея котиков</h1>
      <p className="max-w-md text-lg text-gray-600">
        Здесь будет эмо-котик: эмоции, микрофон и озвучка. Раздел в переносе (подзадача 3.2).
      </p>
    </main>
  );
}
