/* ===== music.js — фоновая музыка: синтезатор Web Audio + плеер MIDI ===== */
'use strict';

const Music = {
  ctx: null, master: null,
  on: false, mode: 'synth',
  schedTimer: null,
  nextTime: 0, step: 0,
  midi: null, midiIndex: 0, midiOffset: 0, midiDur: 0, midiLast: 0,
  lp: null
};

const STEP_DUR = 60 / 128 / 4;   // 16-е ноты при 128 BPM
const TOTAL_STEPS = 64;          // 4 такта

// Ноты: C5=72 ... C6=84
const MELODY = [
  76, 79, 81, 79, 76, 74, 72, 74, 76, 79, 81, 84, 83, 81, 79, 0,
  74, 77, 79, 77, 74, 72, 71, 72, 74, 76, 77, 79, 77, 76, 74, 0,
  72, 76, 79, 81, 79, 76, 74, 72, 74, 76, 79, 81, 84, 83, 81, 79,
  77, 76, 74, 72, 74, 76, 77, 79, 76, 74, 72, 74, 72, 0, 0, 0
];

const CHORDS = [
  { bass: 48, tones: [60, 64, 67] }, // C
  { bass: 43, tones: [62, 67, 71] }, // G
  { bass: 45, tones: [57, 60, 64] }, // Am
  { bass: 41, tones: [53, 57, 60] }  // F
];

function midiToFreq(n) { return 440 * Math.pow(2, (n - 69) / 12); }

function musicCtx() {
  if (!Music.ctx) {
    Music.ctx = new (window.AudioContext || window.webkitAudioContext)();
    Music.master = Music.ctx.createGain();
    Music.master.gain.value = 0.14;
    Music.master.connect(Music.ctx.destination);
  }
  if (Music.ctx.state === 'suspended') Music.ctx.resume();
  return Music.ctx;
}

function tone(freq, when, dur, vol, type) {
  const ctx = Music.ctx;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type || 'triangle';
  osc.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, when);
  g.gain.exponentialRampToValueAtTime(vol, when + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  osc.connect(g).connect(Music.master);
  osc.start(when); osc.stop(when + dur + 0.02);
}

function kick(when) {
  const ctx = Music.ctx;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(140, when);
  osc.frequency.exponentialRampToValueAtTime(45, when + 0.12);
  g.gain.setValueAtTime(0.5, when);
  g.gain.exponentialRampToValueAtTime(0.001, when + 0.18);
  osc.connect(g).connect(Music.master);
  osc.start(when); osc.stop(when + 0.2);
}

function hat(when) {
  const ctx = Music.ctx;
  const len = Math.floor(ctx.sampleRate * 0.05);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource(); src.buffer = buf;
  const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 7000;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.18, when);
  g.gain.exponentialRampToValueAtTime(0.001, when + 0.05);
  src.connect(hp).connect(g).connect(Music.master);
  src.start(when); src.stop(when + 0.06);
}

function snare(when) {
  const ctx = Music.ctx;
  const len = Math.floor(ctx.sampleRate * 0.12);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1800;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.22, when);
  g.gain.exponentialRampToValueAtTime(0.001, when + 0.12);
  src.connect(bp).connect(g).connect(Music.master);
  src.start(when); src.stop(when + 0.14);
}

function scheduleStep(step, when) {
  const bar = Math.floor(step / 16);
  const chord = CHORDS[bar % 4];
  const s = step % 16;

  if (s % 4 === 0) { kick(when); tone(midiToFreq(chord.bass), when, 0.22, 0.22, 'square'); }
  if (s === 4 || s === 12) snare(when);
  if (s % 2 === 1) hat(when);
  if (s === 0 || s === 8) {
    chord.tones.forEach(function (n) { tone(midiToFreq(n), when, 0.5, 0.1, 'triangle'); });
  }
  const m = MELODY[step];
  if (m) tone(midiToFreq(m), when, 0.22, 0.12, 'square');
}

/* ===== Синтезатор ===== */
function synthStart() {
  const ctx = musicCtx();
  Music.step = 0;
  Music.nextTime = ctx.currentTime + 0.1;
  Music.schedTimer = setInterval(function () {
    if (Music.mode !== 'synth' || !Music.on) return;
    const c = musicCtx();
    while (Music.nextTime < c.currentTime + 0.25) {
      scheduleStep(Music.step, Music.nextTime);
      Music.nextTime += STEP_DUR;
      Music.step = (Music.step + 1) % TOTAL_STEPS;
    }
  }, 25);
}

/* ===== MIDI парсер ===== */
function parseMidi(buf) {
  const dv = new DataView(buf);
  if (dv.getUint32(0) !== 0x4D546864) throw new Error('Не MIDI файл');
  const ntrks = dv.getUint16(10);
  const div = dv.getUint16(12) || 480;
  let pos = 14;
  let tempo = 500000;
  const notes = [];
  for (let t = 0; t < ntrks; t++) {
    if (pos + 8 > dv.byteLength) break;
    if (dv.getUint32(pos) !== 0x4D54726B) break;
    const len = dv.getUint32(pos + 4);
    let p = pos + 8, end = p + len, time = 0, running = 0;
    while (p < end && p < dv.byteLength) {
      let delta = 0, b;
      do { b = dv.getUint8(p++); delta = (delta << 7) | (b & 0x7f); } while (b & 0x80);
      time += delta;
      let status = dv.getUint8(p);
      if (status & 0x80) { p++; running = status; } else { status = running; }
      if (status === 0xFF) {
        const meta = dv.getUint8(p++);
        let l = 0; do { b = dv.getUint8(p++); l = (l << 7) | (b & 0x7f); } while (b & 0x80);
        if (meta === 0x51 && l >= 3) tempo = (dv.getUint8(p) << 16) | (dv.getUint8(p + 1) << 8) | dv.getUint8(p + 2);
        p += l;
      } else if (status === 0xF0 || status === 0xF7) {
        let l = 0; do { b = dv.getUint8(p++); l = (l << 7) | (b & 0x7f); } while (b & 0x80);
        p += l;
      } else if (status === 0xF8 || status === 0xFA || status === 0xFB || status === 0xFC || status === 0xFE) {
        // realtime, пропускаем
      } else {
        const hi = status & 0xF0;
        if (hi === 0x90 || hi === 0x80) {
          const note = dv.getUint8(p++);
          const vel = dv.getUint8(p++);
          if (hi === 0x90 && vel > 0) {
            const secPerTick = (tempo / 1e6) / div;
            notes.push({ t: time * secPerTick, note: note, vel: vel });
          }
        } else if (hi === 0xC0 || hi === 0xD0) {
          p += 1;
        } else {
          p += 2;
        }
      }
    }
    pos = end;
  }
  notes.sort(function (a, b) { return a.t - b.t; });
  return notes;
}

function midiSchedule() {
  if (Music.mode !== 'midi' || !Music.on || !Music.midi) return;
  const ctx = Music.ctx;
  const limit = ctx.currentTime - Music.midiStart + 0.5;
  while (Music.midiIndex < Music.midi.length && Music.midi[Music.midiIndex].t < limit) {
    const n = Music.midi[Music.midiIndex];
    const when = Music.midiStart + n.t;
    if (when > ctx.currentTime) {
      tone(midiToFreq(n.note), when, 0.3, 0.04 + (n.vel / 127) * 0.1, 'square');
    }
    Music.midiIndex++;
  }
  if (Music.midiIndex >= Music.midi.length) {
    Music.midiIndex = 0;
    Music.midiStart += Music.midiDur;
  }
}

function midiStart() {
  const ctx = musicCtx();
  Music.midiIndex = 0;
  Music.midiStart = ctx.currentTime + 0.15;
  Music.midiDur = Music.midi.length ? Music.midi[Music.midi.length - 1].t + 0.5 : 5;
  if (Music.schedTimer) clearInterval(Music.schedTimer);
  Music.schedTimer = setInterval(midiSchedule, 100);
}

function loadMidi(url) {
  return fetch(url).then(function (r) {
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.arrayBuffer();
  }).then(function (buf) {
    Music.midi = parseMidi(buf);
    return Music.midi.length;
  });
}

/* ===== Управление ===== */
function stopMusic() {
  if (Music.schedTimer) { clearInterval(Music.schedTimer); Music.schedTimer = null; }
  if (Music.master && Music.ctx) {
    const now = Music.ctx.currentTime;
    Music.master.gain.cancelScheduledValues(now);
    Music.master.gain.setValueAtTime(Music.master.gain.value, now);
    Music.master.gain.linearRampToValueAtTime(0.0001, now + 0.15);
    setTimeout(function () { if (Music.master) Music.master.gain.value = 0.14; }, 200);
  }
  Music.on = false;
}

function startMusic() {
  if (Music.mode === 'midi' && Music.midi && Music.midi.length) midiStart();
  else synthStart();
  Music.on = true;
}

function toggleMusic(ev) {
  if (ev) ev.stopPropagation();
  if (Music.on) stopMusic(); else startMusic();
  updateMusicBtn();
  syncSave();
}

function setMusicMode(mode, ev) {
  if (ev) ev.stopPropagation();
  Music.mode = mode;
  if (Music.on) { stopMusic(); startMusic(); }
  updateMusicBtn();
  syncSave();
}

function syncSave() {
  if (typeof S !== 'undefined' && S) {
    S.musicMode = Music.mode;
    S.musicOn = Music.on;
  }
  if (typeof save === 'function') save();
}

function updateMusicBtn() {
  const b = document.getElementById('btnMusic');
  if (b) b.textContent = Music.on ? '🎵 Музыка: вкл' : '🎵 Музыка: выкл';
  const m1 = document.getElementById('modeSynth');
  const m2 = document.getElementById('modeMidi');
  if (m1) m1.classList.toggle('sel', Music.mode === 'synth');
  if (m2) m2.classList.toggle('sel', Music.mode === 'midi');
}

if (typeof window !== 'undefined') {
  window.Music = Music;
  window.toggleMusic = toggleMusic;
  window.setMusicMode = setMusicMode;
  window.updateMusicBtn = updateMusicBtn;
  window.loadMidi = loadMidi;
}
