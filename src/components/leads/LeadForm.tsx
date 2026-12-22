'use client';

import { useState, type FormEvent } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

/**
 * Форма лид-магнита /free.
 * UTM-метки берутся из query-строки и уходят в /api/leads скрытыми полями.
 * Honeypot-поле website скрыто от пользователя; если его заполнит бот,
 * API вернёт 200 без записи в БД.
 */
export function LeadForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const utmSource = searchParams.get('utm_source') ?? '';
  const utmMedium = searchParams.get('utm_medium') ?? '';
  const utmCampaign = searchParams.get('utm_campaign') ?? '';

  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!consent) {
      setError('Нужно согласие на обработку персональных данных');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          name,
          consent,
          website,
          source: 'free',
          utm_source: utmSource,
          utm_medium: utmMedium,
          utm_campaign: utmCampaign,
        }),
      });

      const data = (await response.json().catch(() => null)) as {
        ok?: unknown;
        error?: unknown;
      } | null;

      if (!response.ok || data?.ok !== true) {
        const message =
          data && typeof data.error === 'string'
            ? data.error
            : 'Не удалось отправить заявку. Попробуйте ещё раз.';
        throw new Error(message);
      }

      router.push('/thanks');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Неизвестная ошибка');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex w-full max-w-md flex-col gap-4 rounded-2xl border border-gray-200 bg-white/80 p-6 text-left text-gray-900 shadow-sm"
    >
      <input type="hidden" name="utm_source" value={utmSource} />
      <input type="hidden" name="utm_medium" value={utmMedium} />
      <input type="hidden" name="utm_campaign" value={utmCampaign} />
      <input type="hidden" name="source" value="free" />

      <label className="flex flex-col gap-1 text-sm font-medium">
        Email
        <input
          type="email"
          name="email"
          required
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="rounded-lg border border-gray-300 bg-transparent px-3 py-2 text-base font-normal"
        />
      </label>

      <label className="flex flex-col gap-1 text-sm font-medium">
        Имя <span className="font-normal text-gray-500">(необязательно)</span>
        <input
          type="text"
          name="name"
          autoComplete="name"
          maxLength={100}
          placeholder="Как к тебе обращаться"
          value={name}
          onChange={(event) => setName(event.target.value)}
          className="rounded-lg border border-gray-300 bg-transparent px-3 py-2 text-base font-normal"
        />
      </label>

      {/* Honeypot: человек не видит и не заполняет, бот обычно заполняет. */}
      <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden="true">
        <label htmlFor="website">Website</label>
        <input
          id="website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(event) => setWebsite(event.target.value)}
        />
      </div>

      <label className="flex items-start gap-2 text-sm text-gray-700">
        <input
          type="checkbox"
          name="consent"
          required
          checked={consent}
          onChange={(event) => setConsent(event.target.checked)}
          className="mt-0.5 h-4 w-4 shrink-0"
        />
        <span>
          Согласен с{' '}
          <a
            href="/legal/privacy"
            target="_blank"
            rel="noreferrer"
            className="font-medium underline"
          >
            политикой обработки персональных данных
          </a>
        </span>
      </label>

      <button
        type="submit"
        disabled={loading}
        className="rounded-xl bg-foreground px-8 py-3 text-base font-semibold text-background transition-opacity hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading ? 'Отправляем...' : 'Получить мини-курс'}
      </button>

      {error && (
        <p role="alert" className="text-sm font-medium text-red-600">
          {error}
        </p>
      )}
    </form>
  );
}
