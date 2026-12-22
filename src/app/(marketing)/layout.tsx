import type { ReactNode } from 'react';
import { MarketingFooter } from '@/components/site/MarketingFooter';
import { MarketingHeader } from '@/components/site/MarketingHeader';
import { playfairDisplay } from '@/lib/site/fonts';

export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <div
      className={`${playfairDisplay.variable} flex min-h-screen flex-col bg-warm-white text-stone-900`}
    >
      <MarketingHeader />
      <div className="flex flex-1 flex-col">{children}</div>
      <MarketingFooter />
    </div>
  );
}
