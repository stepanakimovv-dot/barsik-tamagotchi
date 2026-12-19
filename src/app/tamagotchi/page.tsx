import type { Metadata } from 'next';
import { getAuthenticatedUserId } from '@/lib/supabase/server';
import { TamagotchiLoader } from '@/components/tamagotchi/TamagotchiLoader';

export const metadata: Metadata = {
  title: 'Тамагочи Барсик — Cat Program City',
};

/**
 * Подзадача 3.3: 3D-тамагочи. Страница серверная — читает userId (для неймспейса localStorage)
 * и передаёт в клиентский загрузчик, который монтирует сцену без SSR.
 * Подзадача 3.4 добавит серверный гейтинг премиума (hasPremiumAccess).
 */
export default async function TamagotchiPage() {
  const userId = await getAuthenticatedUserId();

  return <TamagotchiLoader userId={userId ?? ''} />;
}
