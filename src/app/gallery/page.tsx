import type { Metadata } from 'next';
import { EmoCat } from '@/components/emo-cat/EmoCat';

export const metadata: Metadata = {
  title: 'Галерея котиков — Cat Program City',
};

/** Подзадача 3.1/3.2: маршрут «Галерея» с перенесённым эмо-котиком из index.html. */
export default function GalleryPage() {
  return <EmoCat />;
}
