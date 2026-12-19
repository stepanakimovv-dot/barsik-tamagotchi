import Link from 'next/link';
import { getAuthenticatedUserEmail } from '@/lib/supabase/server';
import { LogoutButton } from '@/components/logout-button';

/**
 * Шапка сайта (серверный компонент): показывает email текущего пользователя и
 * кнопку «Выйти», либо ссылку «Войти» для неавторизованных.
 */
export async function SiteHeader() {
  const email = await getAuthenticatedUserEmail();

  return (
    <header className="flex w-full items-center justify-between gap-4 border-b border-gray-200 px-6 py-3 text-sm">
      <div className="flex items-center gap-5">
        <Link href="/" className="font-semibold tracking-tight">
          Cat Program City
        </Link>
        <nav className="flex items-center gap-4 text-gray-600">
          <Link href="/gallery" className="hover:underline">
            Галерея
          </Link>
          {/* Тамагочи грузим полноценной навигацией: 3D-скрипты инициализируются один раз на документ. */}
          <a href="/tamagotchi" className="hover:underline">
            Тамагочи
          </a>
        </nav>
      </div>

      <div className="flex items-center gap-3">
        {email ? (
          <>
            <span className="text-gray-600">{email}</span>
            <LogoutButton />
          </>
        ) : (
          <Link href="/login" className="font-medium underline">
            Войти
          </Link>
        )}
      </div>
    </header>
  );
}
