import type { Metadata } from 'next';
import { getAuthenticatedUserId } from '@/lib/supabase/server';
import { hasEntitlement } from '@/lib/supabase/entitlements';
import { TamagotchiLoader } from '@/components/tamagotchi/TamagotchiLoader';
import { PremiumPaywall } from '@/components/tamagotchi/PremiumPaywall';

export const metadata: Metadata = {
  title: 'Тамагочи Барсик — Cat Program City',
};

/**
 * Подзадача 3.4: 3D-тамагочи под серверным премиум-гейтингом.
 *
 * Проверка выполняется строго на сервере, до рендера. hasEntitlement() читает
 * entitlements cookie-клиентом под RLS (user_id = auth.uid()) — идентичность из сессии,
 * не из аргументов клиента; ошибка чтения → deny (fail-safe).
 *
 * При отсутствии премиума рендерим заглушку и вообще не создаём ветку с TamagotchiLoader, поэтому
 * ни разметка сцены (#scene и т.д.), ни теги next/script трёх 3D-скриптов в ответ не попадают.
 * Клиентской проверки-«защиты» нет: контент приходит только из серверной ветки premium === true.
 */
export default async function TamagotchiPage() {
  const userId = await getAuthenticatedUserId();
  const premium = userId ? await hasEntitlement(userId, 'cat_premium_month') : false;

  if (!premium) {
    return <PremiumPaywall />;
  }

  return <TamagotchiLoader userId={userId ?? ''} />;
}

