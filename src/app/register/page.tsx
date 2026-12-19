'use client';

import { useState } from 'react';
import Link from 'next/link';
import { createBrowserSupabaseClient } from '@/lib/supabase/client';

export default function RegisterPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordRepeat, setPasswordRepeat] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (password !== passwordRepeat) {
      setError('Пароли не совпадают');
      return;
    }

    setLoading(true);

    const supabase = createBrowserSupabaseClient();
    // emailRedirectTo — куда Supabase вернёт пользователя после подтверждения письма.
    const { error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: `${window.location.origin}/api/auth/callback` },
    });

    if (signUpError) {
      setError(signUpError.message);
      setLoading(false);
      return;
    }

    setDone(true);
    setLoading(false);
  }

  if (done) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-6 p-8 text-center">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Подтвердите email</h1>
        <p className="max-w-md text-base text-gray-600">
          Мы отправили письмо со ссылкой для подтверждения на <strong>{email}</strong>. Перейдите по
          ссылке из письма, после чего сможете войти.
        </p>
        <Link
          href="/login"
          className="rounded-xl bg-foreground px-8 py-3 text-base font-semibold text-background transition-opacity hover:opacity-80"
        >
          Перейти ко входу
        </Link>
      </main>
    );
  }

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 p-8">
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Регистрация</h1>

      <form onSubmit={handleSubmit} className="flex w-full max-w-sm flex-col gap-4">
        <label className="flex flex-col gap-1 text-sm font-medium">
          Email
          <input
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            placeholder="you@example.com"
            className="rounded-lg border border-gray-300 bg-transparent px-3 py-2 text-base font-normal"
          />
        </label>

        <label className="flex flex-col gap-1 text-sm font-medium">
          Пароль
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="new-password"
            placeholder="••••••••"
            className="rounded-lg border border-gray-300 bg-transparent px-3 py-2 text-base font-normal"
          />
        </label>

        <label className="flex flex-col gap-1 text-sm font-medium">
          Подтверждение пароля
          <input
            type="password"
            required
            minLength={6}
            value={passwordRepeat}
            onChange={(event) => setPasswordRepeat(event.target.value)}
            autoComplete="new-password"
            placeholder="••••••••"
            className="rounded-lg border border-gray-300 bg-transparent px-3 py-2 text-base font-normal"
          />
        </label>

        <button
          type="submit"
          disabled={loading}
          className="rounded-xl bg-foreground px-8 py-3 text-base font-semibold text-background transition-opacity hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? 'Регистрация...' : 'Зарегистрироваться'}
        </button>

        {error && (
          <p role="alert" className="text-sm font-medium text-red-600">
            {error}
          </p>
        )}
      </form>

      <p className="text-sm text-gray-600">
        Уже есть аккаунт?{' '}
        <Link href="/login" className="font-medium underline">
          Войти
        </Link>
      </p>
    </main>
  );
}
