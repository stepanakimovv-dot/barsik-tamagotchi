'use client';

import { useState } from 'react';
import { TeslaWorkshop } from './TeslaWorkshop';
import { TeslaBuilder } from './TeslaBuilder';

/** Переключатель режимов «Мастерской Теслы»: головоломки и конструктор. */
export function TeslaTabs() {
  const [tab, setTab] = useState<'puzzle' | 'builder'>('puzzle');

  return (
    <div className="flex flex-col gap-6">
      <div className="mx-auto flex rounded-full border border-white/10 bg-night-800/70 p-1">
        <button
          type="button"
          onClick={() => setTab('puzzle')}
          className={`rounded-full px-5 py-2 text-sm font-semibold transition-colors ${
            tab === 'puzzle' ? 'bg-gold-400 text-night-900' : 'text-azure-100/70 hover:text-white'
          }`}
        >
          🧠 Головоломки
        </button>
        <button
          type="button"
          onClick={() => setTab('builder')}
          className={`rounded-full px-5 py-2 text-sm font-semibold transition-colors ${
            tab === 'builder' ? 'bg-gold-400 text-night-900' : 'text-azure-100/70 hover:text-white'
          }`}
        >
          🔧 Конструктор
        </button>
      </div>

      {tab === 'puzzle' ? <TeslaWorkshop /> : <TeslaBuilder />}
    </div>
  );
}
