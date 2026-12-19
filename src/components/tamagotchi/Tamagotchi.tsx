'use client';

import { useCallback, useEffect, useState } from 'react';
import Script from 'next/script';
import './tamagotchi.css';

interface TamagotchiProps {
  /** id текущего пользователя — для неймспейса localStorage (barsik_tamagotchi_v1:<userId>). */
  userId: string;
}

/**
 * 3D-тамагочи (перенос tamagotchi.html, подзадача 3.3).
 *
 * Скрипты — классические и глобальные (объявляют const T/S, функции), поэтому грузим их строго по
 * цепочке three → cat3d → music → tamagotchi через next/script (afterInteractive), чтобы порядок
 * исполнения был гарантирован (three нужен до cat3d, cat3d — до tamagotchi). Каждый следующий
 * скрипт рендерится только после onLoad предыдущего.
 *
 * Разметку из tamagotchi.html воссоздаём в JSX с теми же id (скрипт ищет элементы по id).
 * Инлайновые onclick заменены на React-обработчики, которые вызывают функции из window
 * (tamagotchi.js/music.js сами экспортируют их через window.*). Магазин рисует tamagotchi.js
 * через innerHTML с onclick="buyItem('id')" — там глобальные функции уже есть, поэтому работает.
 *
 * Браузерные API (WebGL/микрофон) трогаются только внутри скриптов/после монтирования.
 */
export function Tamagotchi({ userId }: TamagotchiProps) {
  const [threeReady, setThreeReady] = useState(false);
  const [cat3dReady, setCat3dReady] = useState(false);
  const [musicReady, setMusicReady] = useState(false);

  const call = useCallback((name: string, ...args: unknown[]) => {
    return () => {
      const fn = (window as unknown as Record<string, ((...a: unknown[]) => void) | undefined>)[name];
      if (typeof fn === 'function') fn(...args);
    };
  }, []);

  useEffect(() => {
    return () => {
      const stop = (window as unknown as Record<string, (() => void) | undefined>).stopMic;
      if (typeof stop === 'function') stop();
    };
  }, []);

  return (
    <>
      <Script src="/lib/three.min.js" strategy="afterInteractive" onLoad={() => setThreeReady(true)} />
      {threeReady && (
        <Script src="/js/cat3d.js" strategy="afterInteractive" onLoad={() => setCat3dReady(true)} />
      )}
      {cat3dReady && (
        <Script src="/js/music.js" strategy="afterInteractive" onLoad={() => setMusicReady(true)} />
      )}
      {musicReady && <Script src="/js/tamagotchi.js" strategy="afterInteractive" />}

      <div className="tamagotchi-root">
        <div id="scene" data-user-id={userId} />
        <div id="nightVeil" />
        <header id="topbar">
          <div className="glass" id="catTitle">
            <h1>
              🐱 <span id="catName">Барсик</span>
            </h1>
            <div className="sub">
              <span id="ageLabel">возраст: 0 дней</span> •{' '}
              <span id="careLabel">очков заботы: 0</span>
            </div>
          </div>
          <a className="glass" id="backLink" href="/gallery">
            ← Галерея котиков
          </a>
        </header>

        <aside className="glass" id="stats">
          <div className="stat">
            <div className="row">
              <span>🍖 Сытость</span>
              <span id="valHunger">80%</span>
            </div>
            <div className="bar">
              <div className="fill" id="fillHunger" />
            </div>
          </div>
          <div className="stat">
            <div className="row">
              <span>😸 Настроение</span>
              <span id="valMood">80%</span>
            </div>
            <div className="bar">
              <div className="fill" id="fillMood" />
            </div>
          </div>
          <div className="stat">
            <div className="row">
              <span>⚡ Энергия</span>
              <span id="valEnergy">80%</span>
            </div>
            <div className="bar">
              <div className="fill" id="fillEnergy" />
            </div>
          </div>
          <div className="stat">
            <div className="row">
              <span>🧼 Чистота</span>
              <span id="valClean">80%</span>
            </div>
            <div className="bar">
              <div className="fill" id="fillClean" />
            </div>
          </div>
          <div id="friend">
            <div className="fname" id="friendName">
              Знакомство
            </div>
            <div id="friendBar">
              <div id="friendFill" />
            </div>
          </div>
        </aside>

        <div className="glass" id="thought" />
        <div id="toasts" />

        <div className="glass" id="foodMenu">
          <button type="button" onClick={call('feed', 'fish')}>🐟 Рыбка +30</button>
          <button type="button" onClick={call('feed', 'milk')}>🥛 Молоко +15</button>
          <button type="button" onClick={call('feed', 'candy')}>🍬 Лакомство +10</button>
        </div>

        <nav className="glass" id="actions">
          <button type="button" id="btnFeed" onClick={call('toggleFood')}>🍖 Покормить</button>
          <button type="button" id="btnPlay" onClick={call('startPlay')}>🎾 Поиграть</button>
          <button type="button" id="btnPet" onClick={call('petCat', 1)}>🤚 Погладить</button>
          <button type="button" id="btnWash" onClick={call('washCat')}>🛁 Помыть</button>
          <button type="button" id="btnSleep" onClick={call('toggleSleep')}>💤 Спать</button>
          <button type="button" id="btnMic" onClick={call('toggleMic')}>🎤 Голос</button>
          <button type="button" id="btnShop" onClick={call('toggleShop')}>🛍️ Магазин</button>
          <button type="button" id="btnMusic" onClick={call('toggleMusicPanel')}>🎵 Музыка</button>
          <button type="button" id="btnRoom" onClick={call('toggleRoomPanel')}>🏠 Интерьер</button>
        </nav>

        <div className="glass" id="hint">
          Крути мышкой сцену, зум колёсиком.
          <br />
          Кликай по котику — гладишь!
          <br />
          <div id="micStatus">🎤 Голос: выключен</div>
        </div>

        <div className="glass" id="shopPanel">
          <h3>🛍️ Магазин аксессуаров</h3>
          <div className="coins" id="shopCoins">Очков заботы: 0</div>
          <div className="shop-grid" id="shopGrid" />
        </div>

        <div className="glass" id="musicPanel">
          <div className="row">
            <button type="button" id="modeSynth" onClick={call('setMusicMode', 'synth')}>
              🎵 Синтезатор
            </button>
            <button type="button" id="modeMidi" onClick={call('setMusicMode', 'midi')}>
              🎹 Barbie MIDI
            </button>
          </div>
          <div className="row">
            <button type="button" onClick={call('toggleMusic')}>▶️ Вкл / выкл музыку</button>
          </div>
        </div>

        <div className="glass" id="roomPanel">
          <h3>🏠 Выбери интерьер для Барсика</h3>
          <div className="room-grid">
            <div className="room-card" id="roomBarbie" onClick={call('setRoom', 'barbie')}>
              <div className="em">💗</div>
              <div className="tt">Розовая мечта</div>
              <div className="ds">Классический барби-стиль: розовый пол и коврик</div>
            </div>
            <div className="room-card" id="roomParadise" onClick={call('setRoom', 'paradise')}>
              <div className="em">☁️✨</div>
              <div className="tt">Рай</div>
              <div className="ds">Золото и белое: облака, колонны, арка с крылышками, нимб</div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
