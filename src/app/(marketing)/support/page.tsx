import type { Metadata } from 'next';
import { DonationButtons } from '@/components/site/DonationButtons';
import { PrevNextNav } from '@/components/site/PrevNextNav';
import { DONATIONS } from '@/lib/site/donations';
import { getAuthenticatedUserId } from '@/lib/supabase/server';

export const metadata: Metadata = {
  title: 'Поддержать — Cat Program City',
  description: 'Донаты и информация о том, как поддержать развитие Cat Program City.',
};

export default async function SupportPage() {
  const userId = await getAuthenticatedUserId();
  const authenticated = Boolean(userId);
  const activeDonations = DONATIONS.filter((donation) => donation.url.trim().length > 0);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-10 px-6 py-16">
      <header className="flex flex-col gap-4">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-gold-700">Раздел</p>
        <h1 className="font-display text-4xl font-bold tracking-tight text-stone-900 sm:text-5xl">
          Поддержать
        </h1>
        <p className="max-w-2xl text-lg leading-8 text-stone-600">
          Донаты и информация о том, как поддержать проект. Любая помощь идёт на развитие
          материалов, сайта и новых идей.
        </p>
      </header>

      <section className="flex flex-col gap-4 rounded-2xl border border-gold-200 bg-white p-8">
        <div className="flex flex-col gap-2">
          <h2 className="font-display text-2xl font-semibold text-stone-900">
            Поддержать через ЮKassa
          </h2>
          <p className="max-w-2xl text-base leading-7 text-stone-600">
            Разовый донат на выбранную сумму. Оплата проходит на стороне ЮKassa, а после оплаты
            вы вернётесь на страницу подтверждения.
          </p>
        </div>
        <DonationButtons authenticated={authenticated} />
      </section>

      {activeDonations.length === 0 ? (
        <section className="flex flex-col gap-4 rounded-2xl border border-gold-200 bg-white p-8">
          <h2 className="font-display text-2xl font-semibold text-stone-900">
            Внешние сервисы появятся позже
          </h2>
          <p className="max-w-2xl text-base leading-7 text-stone-600">
            Мы готовим дополнительные способы поддержать проект. Загляни сюда чуть позже — здесь
            появятся актуальные ссылки.
          </p>
          <ul className="flex flex-col gap-2 text-sm text-stone-600">
            {DONATIONS.map((donation) => (
              <li key={donation.label}>
                <span className="font-semibold text-stone-900">{donation.label}</span> —{' '}
                {donation.note}
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <section className="flex flex-col gap-6">
          <h2 className="font-display text-2xl font-semibold text-stone-900">Способы поддержать</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            {activeDonations.map((donation) => (
              <a
                key={donation.label}
                href={donation.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex flex-col gap-2 rounded-2xl border border-gold-200 bg-white p-6 text-stone-900 transition-all hover:-translate-y-0.5 hover:border-gold-500 hover:shadow-sm"
              >
                <span className="font-display text-xl font-semibold">{donation.label}</span>
                <span className="text-sm leading-6 text-stone-600">{donation.note}</span>
                <span className="mt-2 text-sm font-semibold text-gold-700">
                  Перейти <span aria-hidden="true">→</span>
                </span>
              </a>
            ))}
          </div>
        </section>
      )}

      <PrevNextNav currentKey="support" />
    </main>
  );
}
