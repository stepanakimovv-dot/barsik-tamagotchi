'use client';

import { useEffect, useRef } from 'react';
import './emo-cat.css';

type Emotion = 'sleep' | 'purr' | 'meow' | 'hiss';

const LABELS: Record<Emotion, string> = {
  sleep: '😴 Котик дремлет…',
  purr: '😻 Мур-мур-мур… Как приятно!',
  meow: '🐱 Мяу-мяу!',
  hiss: '😾 Ш-ш-ш! Слишком громко!',
};

/**
 * Эмо-котик (перенос index.html, подзадача 3.2).
 * Логика из inline-<script> инкапсулирована в useEffect и работает с DOM внутри rootRef
 * (getElementById заменён на root.querySelector). Разметка статична — React её не перерисовывает,
 * поэтому ручные изменения DOM безопасны. getUserMedia/AudioContext создаются только по действию
 * пользователя и полностью освобождаются в cleanup.
 */
export function EmoCat() {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    // rootEl — non-null ссылка для замыканий (в nested-функциях TS считает root possibly null).
    const rootEl = root;
    const $ = (id: string): Element | null => rootEl.querySelector('#' + id);

    const emo = {
      current: 'sleep' as Emotion,
      micOn: false,
      soundOn: true,
      ctx: null as AudioContext | null,
      analyser: null as AnalyserNode | null,
      stream: null as MediaStream | null,
      timeData: null as Float32Array<ArrayBuffer> | null,
      freqData: null as Uint8Array<ArrayBuffer> | null,
      raf: null as number | null,
      lastChange: 0,
      lastSound: 0,
    };

    function setVisible(id: string, vis: boolean) {
      const el = $(id);
      if (el) el.setAttribute('opacity', vis ? '1' : '0');
    }

    function setEmotion(name: Emotion, force?: boolean) {
      const now = performance.now();
      if (!force && emo.current === name) return;
      if (!force && now - emo.lastChange < 180) return;
      emo.current = name;
      emo.lastChange = now;

      const g = $('emoCatGroup');
      if (g) {
        g.classList.remove('purring', 'hissing', 'sleeping', 'meowing');
        if (name === 'purr') g.classList.add('purring');
        if (name === 'hiss') g.classList.add('hissing');
        if (name === 'sleep') g.classList.add('sleeping');
        if (name === 'meow') g.classList.add('meowing');
      }

      setVisible('eyesOpen', name === 'meow');
      setVisible('eyesHappy', name === 'purr');
      setVisible('eyesClosed', name === 'sleep');
      setVisible('eyesAngry', name === 'hiss');
      setVisible('mouthNeutral', name === 'sleep');
      setVisible('mouthMeow', name === 'meow');
      setVisible('mouthPurr', name === 'purr');
      setVisible('mouthHiss', name === 'hiss');
      setVisible('browLeft', name === 'hiss');
      setVisible('browRight', name === 'hiss');
      setVisible('zzzText', name === 'sleep');
      setVisible('purrWaves', name === 'purr');
      setVisible('hissSparks', name === 'hiss');

      const el = $('earLeft');
      const er = $('earRight');
      if (el && er) {
        if (name === 'hiss') {
          el.setAttribute('transform', 'rotate(-32 100 70)');
          er.setAttribute('transform', 'rotate(32 160 70)');
        } else {
          el.removeAttribute('transform');
          er.removeAttribute('transform');
        }
      }

      const pl = $('pupilLeft');
      const pr = $('pupilRight');
      if (pl && pr) {
        const r = String(name === 'hiss' ? 3 : name === 'meow' ? 6.5 : 5);
        pl.setAttribute('r', r);
        pr.setAttribute('r', r);
      }

      const label = $('emotionLabel');
      if (label) label.textContent = LABELS[name];
    }

    function ensureCtx(): AudioContext | null {
      if (!emo.ctx) {
        const Ctor =
          window.AudioContext ??
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!Ctor) return null;
        emo.ctx = new Ctor();
      }
      if (emo.ctx.state === 'suspended') void emo.ctx.resume();
      return emo.ctx;
    }

    function playMeow() {
      const ctx = ensureCtx();
      if (!ctx) return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(420, t);
      osc.frequency.exponentialRampToValueAtTime(720, t + 0.12);
      osc.frequency.exponentialRampToValueAtTime(340, t + 0.38);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.14, t + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.45);
    }

    function playPurr() {
      const ctx = ensureCtx();
      if (!ctx) return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = 52;
      lfo.frequency.value = 22;
      lfoGain.gain.value = 0.07;
      lfo.connect(lfoGain).connect(gain.gain);
      gain.gain.setValueAtTime(0.09, t);
      gain.gain.linearRampToValueAtTime(0.0001, t + 1.3);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      lfo.start(t);
      osc.stop(t + 1.35);
      lfo.stop(t + 1.35);
    }

    function playHiss() {
      const ctx = ensureCtx();
      if (!ctx) return;
      const t = ctx.currentTime;
      const len = Math.floor(ctx.sampleRate * 0.5);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 2400;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
      src.connect(hp).connect(gain).connect(ctx.destination);
      src.start(t);
    }

    function playFor(name: Emotion) {
      const now = performance.now();
      if (now - emo.lastSound < 450) return;
      emo.lastSound = now;
      if (name === 'meow') playMeow();
      else if (name === 'purr') playPurr();
      else if (name === 'hiss') playHiss();
    }

    function bandAvg(
      freqData: Uint8Array,
      sampleRate: number,
      fftSize: number,
      f1: number,
      f2: number
    ) {
      const hz = sampleRate / fftSize;
      const i1 = Math.max(1, Math.floor(f1 / hz));
      const i2 = Math.min(freqData.length - 1, Math.ceil(f2 / hz));
      let s = 0;
      let n = 0;
      for (let i = i1; i <= i2; i++) {
        s += freqData[i];
        n++;
      }
      return n ? s / n : 0;
    }

    function classify(rms: number): Emotion {
      if (rms < 0.012) return 'sleep';
      const an = emo.analyser;
      const fd = emo.freqData;
      const ctx = emo.ctx;
      if (!an || !fd || !ctx) return 'sleep';
      const sr = ctx.sampleRate;
      const low = bandAvg(fd, sr, an.fftSize, 70, 250);
      const mid = bandAvg(fd, sr, an.fftSize, 250, 900);
      const high = bandAvg(fd, sr, an.fftSize, 900, 4000);
      const loud = rms > 0.16;
      const highDom = high > mid * 1.25 && high > low * 1.25;
      if (loud || (highDom && rms > 0.045)) return 'hiss';
      if (low > mid * 1.12) return 'purr';
      return 'meow';
    }

    function loop() {
      if (!emo.micOn) return;
      emo.raf = requestAnimationFrame(loop);
      const an = emo.analyser;
      const timeData = emo.timeData;
      const freqData = emo.freqData;
      const ctx = emo.ctx;
      if (!an || !timeData || !freqData || !ctx) return;

      if (an.getFloatTimeDomainData) {
        an.getFloatTimeDomainData(timeData);
      } else {
        const b = new Uint8Array(timeData.length);
        an.getByteTimeDomainData(b);
        for (let i = 0; i < b.length; i++) timeData[i] = (b[i] - 128) / 128;
      }
      an.getByteFrequencyData(freqData);

      let sum = 0;
      for (let i = 0; i < timeData.length; i++) sum += timeData[i] * timeData[i];
      const rms = Math.sqrt(sum / timeData.length);

      let maxI = 0;
      let maxV = 0;
      for (let i = 1; i < freqData.length; i++) {
        if (freqData[i] > maxV) {
          maxV = freqData[i];
          maxI = i;
        }
      }
      const binHz = ctx.sampleRate / an.fftSize;
      const peak = maxV > 40 ? maxI * binHz : 0;

      const fill = $('volumeFill') as HTMLElement | null;
      if (fill) fill.style.width = Math.min(100, rms * 380) + '%';
      const freqLabel = $('freqLabel');
      if (freqLabel) {
        freqLabel.textContent = peak ? 'частота: ' + Math.round(peak) + ' Гц' : 'частота: —';
      }

      const next = classify(rms);
      if (next !== emo.current) {
        setEmotion(next);
        if (emo.soundOn && next !== 'sleep') playFor(next);
      }
    }

    async function toggleMic() {
      const btn = $('micBtn');
      const status = $('micStatus');
      if (emo.micOn) {
        stopMic();
        if (btn) {
          btn.textContent = '🎤 Включить микрофон';
          btn.classList.remove('listening');
        }
        if (status) status.textContent = 'Микрофон выключен. Демо-кнопки работают всегда!';
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
        });
        emo.stream = stream;
        const ctx = ensureCtx();
        if (!ctx) throw new Error('AudioContext недоступен');
        const src = ctx.createMediaStreamSource(stream);
        const an = ctx.createAnalyser();
        an.fftSize = 2048;
        an.smoothingTimeConstant = 0.45;
        src.connect(an);
        emo.analyser = an;
        emo.timeData = new Float32Array(an.fftSize);
        emo.freqData = new Uint8Array(an.frequencyBinCount);
        emo.micOn = true;
        if (btn) {
          btn.textContent = '🎤 Выключить микрофон';
          btn.classList.add('listening');
        }
        if (status) status.textContent = '🎤 Слушаю… Погуди, помяукай или посвисти!';
        loop();
      } catch {
        if (status) {
          status.textContent =
            '❌ Нет доступа к микрофону. Разреши доступ в браузере или используй демо-кнопки!';
        }
      }
    }

    function stopMic() {
      emo.micOn = false;
      if (emo.raf) cancelAnimationFrame(emo.raf);
      emo.raf = null;
      if (emo.stream) {
        emo.stream.getTracks().forEach((t) => t.stop());
        emo.stream = null;
      }
      emo.analyser = null;
      setEmotion('sleep', true);
      const fill = $('volumeFill') as HTMLElement | null;
      if (fill) fill.style.width = '0%';
      const freqLabel = $('freqLabel');
      if (freqLabel) freqLabel.textContent = 'частота: —';
    }

    function toggleSound() {
      emo.soundOn = !emo.soundOn;
      const btn = $('soundBtn');
      if (btn) btn.textContent = emo.soundOn ? '🔔 Звук котика: вкл' : '🔕 Звук котика: выкл';
    }

    function demoEmotion(name: Emotion) {
      setEmotion(name, true);
      if (emo.soundOn && name !== 'sleep') playFor(name);
    }

    function sayMeow(card: Element) {
      const nameEl = card.querySelector('h3');
      const el = $('meowText') as HTMLElement | null;
      if (!el) return;
      el.textContent = (nameEl ? nameEl.textContent : '') + ' говорит: Мяу! 🐱';
      el.classList.remove('show');
      void el.offsetWidth;
      el.classList.add('show');
      window.setTimeout(() => el.classList.remove('show'), 1200);
    }

    function changeTheme(theme: string) {
      const bg =
        theme === 'pink'
          ? 'linear-gradient(135deg, #ffeef8, #ffe5ec)'
          : theme === 'blue'
            ? 'linear-gradient(135deg, #e0f7fa, #b2ebf2)'
            : theme === 'green'
              ? 'linear-gradient(135deg, #e8f5e9, #c8e6c9)'
              : 'linear-gradient(135deg, #ffeef8 0%, #e0f7fa 100%)';
      rootEl.style.background = bg;
      rootEl.querySelectorAll('.controls button').forEach((b) => b.classList.remove('active'));
      const btn = $('btn' + theme.charAt(0).toUpperCase() + theme.slice(1));
      if (btn) btn.classList.add('active');
    }

    const cleanups: Array<() => void> = [];
    const on = (el: Element | null, type: string, handler: EventListener) => {
      if (!el) return;
      el.addEventListener(type, handler);
      cleanups.push(() => el.removeEventListener(type, handler));
    };

    on($('emoCatSvg'), 'click', () => demoEmotion('meow'));
    on($('micBtn'), 'click', (ev) => {
      ev.stopPropagation();
      void toggleMic();
    });
    on($('soundBtn'), 'click', () => toggleSound());
    rootEl.querySelectorAll('[data-emotion]').forEach((btn) => {
      on(btn, 'click', () => demoEmotion(btn.getAttribute('data-emotion') as Emotion));
    });
    rootEl.querySelectorAll('.cat-card').forEach((card) => {
      on(card, 'click', () => sayMeow(card));
    });
    rootEl.querySelectorAll('[data-theme]').forEach((btn) => {
      on(btn, 'click', () => changeTheme(btn.getAttribute('data-theme') || 'default'));
    });

    const onUnload = () => stopMic();
    window.addEventListener('beforeunload', onUnload);
    cleanups.push(() => window.removeEventListener('beforeunload', onUnload));

    setEmotion('sleep', true);

    return () => {
      stopMic();
      if (emo.ctx) {
        void emo.ctx.close();
        emo.ctx = null;
      }
      cleanups.forEach((fn) => fn());
    };
  }, []);

  return (
    <div ref={rootRef} className="emo-cat-root">
      <h1>Милашки-котики 🖤💔</h1>

      {/* Полная навигация: 3D-скрипты тамагочи инициализируются один раз на документ. */}
      <a className="tama-link" href="/tamagotchi">
        🐱📟 Тамагочи Барсик — поиграть!
      </a>

      <section className="emo-cat-section">
        <h2>🎤 Эмо-котик Барсик слушает тебя</h2>
        <svg id="emoCatSvg" viewBox="0 0 260 260" xmlns="http://www.w3.org/2000/svg">
          <g id="emoCatGroup">
            <path id="catTail" d="M195 195 Q235 190 240 155 Q238 130 220 138" fill="none" stroke="#f8d7da" strokeWidth="13" strokeLinecap="round" />
            <ellipse cx="130" cy="195" rx="62" ry="52" fill="#f8d7da" />
            <ellipse cx="130" cy="205" rx="38" ry="32" fill="#fdeef0" />
            <ellipse cx="105" cy="238" rx="16" ry="9" fill="#f3c6cb" />
            <ellipse cx="155" cy="238" rx="16" ry="9" fill="#f3c6cb" />
            <g id="earLeft">
              <path d="M85 78 L72 38 L112 62 Z" fill="#f8d7da" />
              <path d="M88 70 L80 48 L104 62 Z" fill="#ffb6c1" />
            </g>
            <g id="earRight">
              <path d="M175 78 L188 38 L148 62 Z" fill="#f8d7da" />
              <path d="M172 70 L180 48 L156 62 Z" fill="#ffb6c1" />
            </g>
            <circle cx="130" cy="105" r="55" fill="#f8d7da" />
            <path d="M108 42 L115 26 L122 40 L130 28 L138 40 L145 26 L152 42 Z" fill="#ffd700" stroke="#b8860b" strokeWidth="2" />
            <rect x="106" y="42" width="48" height="8" rx="2" fill="#ffd700" />
            <line id="browLeft" x1="95" y1="80" x2="115" y2="86" stroke="#b06a74" strokeWidth="3.5" strokeLinecap="round" opacity="0" />
            <line id="browRight" x1="165" y1="80" x2="145" y2="86" stroke="#b06a74" strokeWidth="3.5" strokeLinecap="round" opacity="0" />
            <g id="eyesOpen">
              <ellipse cx="107" cy="98" rx="9" ry="11" fill="#fff" />
              <ellipse cx="153" cy="98" rx="9" ry="11" fill="#fff" />
              <circle id="pupilLeft" cx="107" cy="99" r="5" fill="#333" />
              <circle id="pupilRight" cx="153" cy="99" r="5" fill="#333" />
              <circle cx="109" cy="96" r="1.8" fill="white" />
              <circle cx="155" cy="96" r="1.8" fill="white" />
            </g>
            <g id="eyesHappy" opacity="0">
              <path d="M97 98 Q107 88 117 98" fill="none" stroke="#333" strokeWidth="4" strokeLinecap="round" />
              <path d="M143 98 Q153 88 163 98" fill="none" stroke="#333" strokeWidth="4" strokeLinecap="round" />
            </g>
            <g id="eyesClosed" opacity="0">
              <path d="M97 100 Q107 106 117 100" fill="none" stroke="#333" strokeWidth="4" strokeLinecap="round" />
              <path d="M143 100 Q153 106 163 100" fill="none" stroke="#333" strokeWidth="4" strokeLinecap="round" />
            </g>
            <g id="eyesAngry" opacity="0">
              <path d="M96 94 L118 100 L96 104 Z" fill="#333" />
              <path d="M164 94 L142 100 L164 104 Z" fill="#333" />
            </g>
            <circle id="blushLeft" cx="92" cy="115" r="7" fill="#ffb6c1" opacity="0.5" />
            <circle id="blushRight" cx="168" cy="115" r="7" fill="#ffb6c1" opacity="0.5" />
            <path d="M124 112 L136 112 L130 120 Z" fill="#d65a7a" />
            <path id="mouthNeutral" d="M130 120 Q124 128 116 124 M130 120 Q136 128 144 124" fill="none" stroke="#a05a6a" strokeWidth="3" strokeLinecap="round" />
            <ellipse id="mouthMeow" cx="130" cy="132" rx="10" ry="12" fill="#8a3a4a" opacity="0" />
            <path id="mouthPurr" d="M116 126 Q130 138 144 126" fill="none" stroke="#a05a6a" strokeWidth="3.5" strokeLinecap="round" opacity="0" />
            <g id="mouthHiss" opacity="0">
              <path d="M112 124 Q130 144 148 124 Q130 134 112 124 Z" fill="#8a3a4a" />
              <path d="M118 126 L121 133 L124 126 Z" fill="white" />
              <path d="M136 126 L139 133 L142 126 Z" fill="white" />
              <path d="M126 136 L128 130 L130 136 Z" fill="white" />
            </g>
            <g id="whiskers" stroke="#999" strokeWidth="2" strokeLinecap="round">
              <line x1="92" y1="112" x2="62" y2="108" />
              <line x1="92" y1="120" x2="62" y2="122" />
              <line x1="168" y1="112" x2="198" y2="108" />
              <line x1="168" y1="120" x2="198" y2="122" />
            </g>
          </g>
          <text id="zzzText" x="190" y="60" fontSize="24" fill="#6a0dad" opacity="0">Z z z</text>
          <g id="purrWaves" opacity="0" stroke="#d65a7a" fill="none" strokeWidth="2.5">
            <path className="purr-wave" d="M40 140 Q30 130 40 120" />
            <path className="purr-wave w2" d="M28 148 Q14 130 28 112" />
            <path className="purr-wave w3" d="M220 140 Q230 130 220 120" />
          </g>
          <g id="hissSparks" opacity="0" stroke="#ff1493" strokeWidth="3" strokeLinecap="round">
            <line x1="48" y1="70" x2="38" y2="58" />
            <line x1="56" y1="58" x2="52" y2="44" />
            <line x1="212" y1="70" x2="222" y2="58" />
            <line x1="204" y1="58" x2="208" y2="44" />
          </g>
        </svg>

        <div className="emotion-label" id="emotionLabel">😴 Котик дремлет…</div>

        <div className="meter-wrap">
          <span>🔊</span>
          <div className="meter">
            <div className="meter-fill" id="volumeFill" />
          </div>
          <span className="freq-label" id="freqLabel">частота: —</span>
        </div>

        <div className="mic-controls">
          <button id="micBtn" type="button">🎤 Включить микрофон</button>
          <button id="soundBtn" type="button">🔔 Звук котика: вкл</button>
        </div>

        <div className="demo-controls">
          <button type="button" data-emotion="sleep">😴 Сон</button>
          <button type="button" data-emotion="purr">😻 Мурчание</button>
          <button type="button" data-emotion="meow">🐱 Мяу</button>
          <button type="button" data-emotion="hiss">😾 Шипение</button>
        </div>

        <div className="mic-status" id="micStatus">
          Нажми «Включить микрофон» — котик начнёт слушать!
        </div>
        <div className="hint">
          Низкий гул (бас) → 😻 мурчание &nbsp;•&nbsp; обычный голос → 🐱 мяу
          <br />
          Свист / писк / громкий крик → 😾 шипение &nbsp;•&nbsp; тишина → 😴 сон
        </div>
      </section>

      <div className="gallery">
        <div className="cat-card">
          <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
            <ellipse cx="100" cy="130" rx="48" ry="52" fill="#f8d7da" />
            <circle cx="100" cy="76" r="36" fill="#f8d7da" />
            <path d="M70 58 Q65 32 85 52 Q95 46 105 58" fill="none" stroke="#f8d7da" strokeWidth="9" strokeLinecap="round" />
            <path d="M130 58 Q135 32 115 52 Q105 46 95 58" fill="none" stroke="#f8d7da" strokeWidth="9" strokeLinecap="round" />
            <path d="M78 32 L85 18 L92 32 L98 22 L104 32 L110 18 L118 32 Z" fill="#ffd700" stroke="#b8860b" strokeWidth="2" />
            <rect x="75" y="32" width="50" height="10" fill="#ffd700" />
            <circle cx="88" cy="73" r="4" fill="#333" />
            <circle cx="112" cy="73" r="4" fill="#333" />
            <circle cx="89" cy="72" r="1.5" fill="white" />
            <circle cx="113" cy="72" r="1.5" fill="white" />
            <circle cx="100" cy="81" r="4.5" fill="#d65a7a" />
            <line x1="72" y1="84" x2="58" y2="84" stroke="#999" strokeWidth="2" />
            <line x1="128" y1="84" x2="142" y2="84" stroke="#999" strokeWidth="2" />
            <path d="M142 128 Q162 128 168 110 Q162 92 150 98" fill="none" stroke="#f8d7da" strokeWidth="9" strokeLinecap="round" />
          </svg>
          <h3>Барсик</h3>
          <p>Сидит и ждёт лакомство</p>
        </div>

        <div className="cat-card">
          <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
            <ellipse cx="100" cy="122" rx="62" ry="34" fill="#ffe066" />
            <circle cx="118" cy="92" r="30" fill="#ffe066" />
            <path d="M94 76 Q90 58 108 62 Q118 54 126 76" fill="none" stroke="#ffe066" strokeWidth="8" strokeLinecap="round" />
            <path d="M142 76 Q146 58 128 62 Q118 54 110 76" fill="none" stroke="#ffe066" strokeWidth="8" strokeLinecap="round" />
            <circle className="luna-eye" cx="108" cy="90" r="3" fill="#333" />
            <circle className="luna-eye" cx="128" cy="90" r="3" fill="#333" />
            <circle cx="118" cy="96" r="3" fill="#d65a7a" />
            <line x1="94" y1="98" x2="84" y2="98" stroke="#999" strokeWidth="2" />
            <line x1="142" y1="98" x2="152" y2="98" stroke="#999" strokeWidth="2" />
            <ellipse cx="80" cy="140" rx="12" ry="6" fill="#ffe066" />
            <ellipse cx="120" cy="140" rx="12" ry="6" fill="#ffe066" />
          </svg>
          <h3>Луна</h3>
          <p>Лежит на солнышке и мурлычет</p>
        </div>

        <div className="cat-card">
          <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
            <circle cx="100" cy="100" r="42" fill="#ffd9d9" />
            <path d="M68 70 Q64 52 84 60 Q94 52 102 70" fill="none" stroke="#ffd9d9" strokeWidth="8" strokeLinecap="round" />
            <path d="M132 70 Q136 52 116 60 Q106 52 98 70" fill="none" stroke="#ffd9d9" strokeWidth="8" strokeLinecap="round" />
            <circle cx="90" cy="96" r="3" fill="#333" />
            <circle cx="110" cy="96" r="3" fill="#333" />
            <circle cx="100" cy="104" r="3.5" fill="#d65a7a" />
            <path d="M100 138 Q94 132 88 138 Q82 144 88 150 Q100 162 100 162 Q100 162 112 150 Q118 144 112 138 Q106 132 100 138" fill="#ff6b9d" />
          </svg>
          <h3>Мурка</h3>
          <p>Дарит сердечко 💖</p>
        </div>

        <div className="cat-card">
          <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
            <ellipse cx="100" cy="128" rx="46" ry="48" fill="#d4a373" />
            <circle cx="100" cy="82" r="34" fill="#d4a373" />
            <path d="M74 64 Q70 38 88 56 Q98 50 106 64" fill="none" stroke="#d4a373" strokeWidth="8" strokeLinecap="round" />
            <path d="M126 64 Q130 38 112 56 Q102 50 94 64" fill="none" stroke="#d4a373" strokeWidth="8" strokeLinecap="round" />
            <circle cx="88" cy="80" r="4" fill="#333" />
            <circle cx="112" cy="80" r="4" fill="#333" />
            <circle cx="100" cy="88" r="4" fill="#c16a4a" />
            <line x1="74" y1="90" x2="60" y2="90" stroke="#8b6a50" strokeWidth="2" />
            <line x1="126" y1="90" x2="140" y2="90" stroke="#8b6a50" strokeWidth="2" />
            <path d="M140 124 Q160 124 168 106 Q162 88 150 94" fill="none" stroke="#d4a373" strokeWidth="8" strokeLinecap="round" />
            <circle cx="72" cy="152" r="10" fill="#d4a373" />
          </svg>
          <h3>Тимофей</h3>
          <p>Черепаховый красавец</p>
        </div>
      </div>

      <div className="meow" id="meowText" />

      <div className="controls">
        <button type="button" id="btnPink" data-theme="pink">Розовая тема</button>
        <button type="button" id="btnBlue" data-theme="blue">Синяя тема</button>
        <button type="button" id="btnGreen" data-theme="green">Зелёная тема</button>
        <button type="button" id="btnDefault" data-theme="default">По умолчанию</button>
      </div>
    </div>
  );
}
