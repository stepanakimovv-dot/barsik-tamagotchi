'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createBrowserSupabaseClient } from '@/lib/supabase/client';

/** Кнопка выхода: signOut() очищает cookie-сессию, затем возврат на /login. */
export function LogoutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    setLoading(true);

    const supabase = createBrowserSupabaseClient();
    const { error } = await supabase.auth.signOut();

    if (error) {
      setLoading(false);
      return;
    }

    router.push('/login');
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={loading}
      className="rounded-lg border border-gray-300 px-3 py-1 font-medium transition-opacity hover:opacity-70 disabled:cursor-not-allowed disabled:opacity-50"
    >
      {loading ? 'Выход...' : 'Выйти'}
    </button>
  );
}
