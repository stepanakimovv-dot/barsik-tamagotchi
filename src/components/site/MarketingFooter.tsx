import Link from 'next/link';
import { Emblem } from '@/components/site/Emblem';

/** Подвал публичных страниц: юридические документы и ссылка «О проекте». */
export function MarketingFooter() {
  return (
    <footer className="border-t border-gold-200 bg-warm-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-6 py-8 text-sm text-stone-600 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-center gap-2 font-display text-base font-semibold text-stone-900">
          <Emblem size={24} />
          <span>Cat Program City</span>
        </p>

        <nav aria-label="Документы и информация" className="flex flex-wrap gap-x-5 gap-y-2">
          <Link href="/about" className="transition-colors hover:text-gold-700">
            О проекте
          </Link>
          <Link href="/legal/offer" className="transition-colors hover:text-gold-700">
            Оферта
          </Link>
          <Link href="/legal/privacy" className="transition-colors hover:text-gold-700">
            Политика конфиденциальности
          </Link>
          <Link href="/legal/refund" className="transition-colors hover:text-gold-700">
            Условия возврата
          </Link>
        </nav>
      </div>
    </footer>
  );
}
