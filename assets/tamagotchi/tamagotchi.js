/* ===== tamagotchi.js — жизнь, забота, сохранение, микрофон, мини-игра ===== */
'use strict';

const BASE_KEY = 'barsik_tamagotchi_v1';

// Неймспейс по пользователю: id берём из data-user-id на #scene (его выставляет React-обёртка
// Tamagotchi.tsx). Без него — старое поведение (общий ключ), что сохраняет совместимость.
function tamaUserId() {
  try {
    const el = document.getElementById('scene');
    return el && el.dataset ? String(el.dataset.userId || '') : '';
  } catch (e) { return ''; }
}
const TAMA_UID = tamaUserId();
const KEY = TAMA_UID ? BASE_KEY + ':' + TAMA_UID : BASE_KEY;
// Без авторизации userId пустой — облако недоступно, играем только на localStorage.
const CLOUD_ENABLED = Boolean(TAMA_UID);

// Задача 9: облако — source of truth, localStorage — кэш/офлайн-буфер.
// hadLocalState — были ли данные локально (для одноразового переноса v1 → облако).
let hadLocalState = false;

const S = {
  hunger: 80, mood: 80, energy: 80, clean: 80,
  care: 0, born: Date.now(), last: Date.now(),
  sleeping: false, games: 0, fish: 0,
  achievements: [], owned: [], worn: [],
  musicMode: 'synth', musicOn: false, roomStyle: 'barbie'
};

const FRIENDS = [
  { need: 0, name: 'Знакомство' },
  { need: 50, name: 'Дружба' },
  { need: 200, name: 'Лучший друг' },
  { need: 500, name: 'Родственная душа 💖' }
];

const ACH = {
  first_fish: { icon: '🐟', text: 'Первая рыбка!' },
  games_10: { icon: '🎾', text: '10 игр вместе!' },
  week: { icon: '📅', text: 'Неделя вместе!' },
  clean: { icon: '🫧', text: 'Чистюля — чистота 100!' },
  friend_2: { icon: '🌟', text: 'Вы стали лучшими друзьями!' },
  soul: { icon: '💖', text: 'Родственная душа!' },
  fashion: { icon: '🕶️', text: 'Модник — 3 аксессуара!' }
};

function $(id) { return document.getElementById(id); }
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

function load() {
  try {
    let raw = localStorage.getItem(KEY);
    if (!raw && TAMA_UID) raw = localStorage.getItem(BASE_KEY); // миграция со старого общего ключа
    if (raw) {
      hadLocalState = true;
      const d = JSON.parse(raw);
      Object.assign(S, d);
      S.sleeping = false;
      // Офлайн-жизнь (мягкая — котик не «умирает»)
      if (offlineDecay(d.last)) {
        setTimeout(function () {
          thought('С возвращением! Я скучал… 🥺');
        }, 800);
      }
    }
  } catch (e) { /* первый запуск */ }
  // 👑 Корона — базовый аксессуар: всегда в наличии и надета по умолчанию
  if (!S.owned) S.owned = [];
  if (!S.worn) S.worn = [];
  if (S.owned.indexOf('crown') < 0) {
    S.owned.push('crown');
    S.worn.push('crown');
  }
}

function writeCache() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
}

function save() {
  S.last = Date.now();
  writeCache();
}

/* Мягкая офлайн-жизнь (котик не «умирает»): затухание шкал по времени отсутствия. */
function offlineDecay(lastTs) {
  const mins = Math.max(0, (Date.now() - (lastTs || Date.now())) / 60000);
  if (mins <= 1) return false;
  S.hunger = clamp(S.hunger - mins * 1.4, 15, 100);
  S.mood = clamp(S.mood - mins * 1.0, 15, 100);
  S.energy = clamp(S.energy - mins * 0.7, 15, 100);
  S.clean = clamp(S.clean - mins * 0.6, 15, 100);
  return true;
}

/* ===== Облако (Supabase через /api/tamagotchi/state) ===== */
const CLOUD_DEBOUNCE = 5000;   // значимое действие → отправка ~через 5 с (первый-выигрывает)
const CLOUD_SNAPSHOT = 60000;  // периодический снапшот — покрывает затухание шкал в простое
const cloud = { timer: null, lastSent: '', inflight: false, offlineToasted: false, ready: false, pending: false };

// Снимок S без транзиентных полей (sleeping не персистим — как и раньше сбрасывался при загрузке).
function cloudSnapshot() {
  const s = {};
  for (const k in S) if (k !== 'sleeping') s[k] = S[k];
  return s;
}

function offlineNotice() { // тост однократный за сессию
  if (cloud.offlineToasted) return;
  cloud.offlineToasted = true;
  toast('⚠️ Оффлайн — прогресс временно локально, синхронизируем');
}

// keepalive: тело ≤ 16 КБ, лимит браузера ~64 КБ — укладываемся с запасом (в полёт идёт последний снапшот).
function cloudSend(snap, keepalive) {
  const json = JSON.stringify({ state: snap });
  return fetch('/api/tamagotchi/state', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    keepalive: !!keepalive,
    body: json
  }).then(function (r) {
    if (r.ok) { cloud.lastSent = json; cloud.offlineToasted = false; return true; }
    offlineNotice(); return false;
  }).catch(function () { offlineNotice(); return false; });
}

// Отправляем, только если снапшот отличается от последнего УСПЕШНО отправленного (dirty-детект).
// force=true (выгрузка страницы) обходит guard inflight — повторная попытка вместо молчаливой потери.
function cloudFlush(keepalive, force) {
  if (!CLOUD_ENABLED) return;
  // До ответа cloudLoad НЕ отправляем: иначе дефолт нового устройства затрёт облако (гонка первых секунд).
  if (!cloud.ready) { cloud.pending = true; return; }
  if (cloud.inflight && !force) return;
  const snap = cloudSnapshot();
  const json = JSON.stringify({ state: snap });
  if (json === cloud.lastSent) return; // нечего отправлять — лишних записей нет
  cloud.inflight = true;
  cloudSend(snap, keepalive).then(function () { cloud.inflight = false; });
}

// Дебаунс значимых действий: план на одно окно; таймер НЕ сбрасывается на каждом изменении.
function cloudMarkDirty() {
  if (!CLOUD_ENABLED) return;
  if (cloud.timer) return;
  cloud.timer = setTimeout(function () { cloud.timer = null; cloudFlush(false); }, CLOUD_DEBOUNCE);
}

// Применяем состояние из облака (source of truth) + офлайн-затухание по своему last.
function applyRemote(state) {
  Object.assign(S, state);
  S.sleeping = false;
  const offline = offlineDecay(S.last);
  writeCache(); // кэш пишем без изменения S.last
  applyAccessories(S.worn);
  buildRoom(S.roomStyle || 'barbie');
  updateRoomBtns();
  Music.mode = S.musicMode || 'synth';
  updateMusicBtn();
  updateUI();
  if (offline) setTimeout(function () { thought('С возвращением! Я скучал… 🥺'); }, 800);
}

// Первичная загрузка. Облако — источник истины, но более свежее ЛОКАЛЬНОЕ состояние не затираем
// (сценарий: играли оффлайн, PUT не прошёл; при следующем входе уходим в облако, а не обратно).
// Гонка первых секунд закрыта: до ответа cloudLoad flush буферизуется (cloud.ready=false), поэтому
// ранние действия не улетают в облако; без локального кэша (новое устройство) облако применяется
// целиком. Сравнение по last выполняется ТОЛЬКО когда локальный снапшот реально был (hadLocalState).
function cloudLoad() {
  if (!CLOUD_ENABLED) return;
  fetch('/api/tamagotchi/state', { credentials: 'same-origin' })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (data) {
      cloud.ready = true; // облако ответило — снимаем буферизацию flush
      if (!data) { offlineNotice(); cloudFlushPending(); return; } // сеть/сервер недоступны — играем из кэша
      if (data.state) {
        // Если локального кэша нет (другой браузер / пустой localStorage), доверяем облаку:
        // S.last по умолчанию = Date.now() (время старта скрипта) и «новее» серверного, поэтому без
        // проверки hadLocalState дефолтное состояние затирало бы прогресс в облаке (баг экономики).
        if (hadLocalState && (S.last || 0) > (data.state.last || 0)) {
          cloudFlush(false); // локальное свежее — уходим в облако
        } else {
          applyRemote(data.state);
          cloud.lastSent = JSON.stringify({ state: cloudSnapshot() }); // применили облако — не эхо-заливаем
        }
      } else if (hadLocalState) {
        cloudFlush(false); // миграция v1: сервер пуст (last=0) → локальное состояние
      }
      cloudFlushPending();
    })
    .catch(function () { offlineNotice(); cloud.ready = true; cloudFlushPending(); });
}

// Сбрасываем накопленный (забуференный до ответа cloudLoad) flush — с учётом ready.
function cloudFlushPending() {
  if (cloud.pending) { cloud.pending = false; cloudFlush(false); }
}

function ageDays() {
  return Math.floor((Date.now() - S.born) / 86400000);
}

function friendIdx() {
  let i = 0;
  for (let k = 0; k < FRIENDS.length; k++) if (S.care >= FRIENDS[k].need) i = k;
  return i;
}

function updateUI() {
  const map = [
    ['Hunger', S.hunger], ['Mood', S.mood], ['Energy', S.energy], ['Clean', S.clean]
  ];
  map.forEach(function (p) {
    const v = Math.round(p[1]);
    $('val' + p[0]).textContent = v + '%';
    $('fill' + p[0]).style.width = v + '%';
    $('fill' + p[0]).classList.toggle('low', v < 30);
  });
  $('ageLabel').textContent = 'возраст: ' + ageDays() + ' дн.';
  $('careLabel').textContent = 'очков заботы: ' + S.care;
  const fi = friendIdx();
  $('friendName').textContent = FRIENDS[fi].name;
  const nxt = FRIENDS[fi + 1];
  const pct = nxt ? clamp((S.care - FRIENDS[fi].need) / (nxt.need - FRIENDS[fi].need) * 100, 0, 100) : 100;
  $('friendFill').style.width = pct + '%';
}

function addCare(n) {
  const before = friendIdx();
  S.care += n;
  const after = friendIdx();
  if (after > before) {
    toast('🎉 Новый уровень дружбы: ' + FRIENDS[after].name);
    if (FRIENDS[after].name.indexOf('Лучший') >= 0) unlock('friend_2');
    if (FRIENDS[after].name.indexOf('Родственная') >= 0) unlock('soul');
  }
}

function unlock(id) {
  if (S.achievements.indexOf(id) >= 0) return;
  S.achievements.push(id);
  const a = ACH[id];
  if (a) toast(a.icon + ' Достижение: ' + a.text);
  save();
  cloudMarkDirty();
}

let thoughtTimer = null;
function thought(text) {
  const el = $('thought');
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(thoughtTimer);
  thoughtTimer = setTimeout(function () { el.classList.remove('show'); }, 2800);
}

function toast(text) {
  const box = $('toasts');
  const el = document.createElement('div');
  el.className = 'toast glass';
  el.textContent = text;
  box.appendChild(el);
  setTimeout(function () { el.remove(); }, 3800);
}

/* ===== Звуки котика (Web Audio) ===== */
const snd = { ctx: null, on: true, last: 0 };

function ensureCtx() {
  if (!snd.ctx) snd.ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (snd.ctx.state === 'suspended') snd.ctx.resume();
  return snd.ctx;
}

function playMeow() {
  const ctx = ensureCtx(), t = ctx.currentTime;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(420, t);
  osc.frequency.exponentialRampToValueAtTime(720, t + 0.12);
  osc.frequency.exponentialRampToValueAtTime(340, t + 0.38);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.12, t + 0.05);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
  osc.connect(g).connect(ctx.destination);
  osc.start(t); osc.stop(t + 0.45);
}

function playPurr() {
  const ctx = ensureCtx(), t = ctx.currentTime;
  const osc = ctx.createOscillator(), lfo = ctx.createOscillator();
  const lg = ctx.createGain(), g = ctx.createGain();
  osc.type = 'triangle'; osc.frequency.value = 52;
  lfo.frequency.value = 22; lg.gain.value = 0.06;
  lfo.connect(lg).connect(g.gain);
  g.gain.setValueAtTime(0.08, t);
  g.gain.linearRampToValueAtTime(0.0001, t + 1.2);
  osc.connect(g).connect(ctx.destination);
  osc.start(t); lfo.start(t);
  osc.stop(t + 1.25); lfo.stop(t + 1.25);
}

function playHiss() {
  const ctx = ensureCtx(), t = ctx.currentTime;
  const len = Math.floor(ctx.sampleRate * 0.4);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource(); src.buffer = buf;
  const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2400;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.1, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
  src.connect(hp).connect(g).connect(ctx.destination);
  src.start(t);
}

function playPop() {
  const ctx = ensureCtx(), t = ctx.currentTime;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(500, t);
  osc.frequency.exponentialRampToValueAtTime(900, t + 0.08);
  g.gain.setValueAtTime(0.08, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
  osc.connect(g).connect(ctx.destination);
  osc.start(t); osc.stop(t + 0.15);
}

// Чавканье
function playChew() {
  const ctx = ensureCtx(), t = ctx.currentTime;
  for (let i = 0; i < 2; i++) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    const tt = t + i * 0.11;
    o.type = 'square';
    o.frequency.setValueAtTime(200, tt);
    o.frequency.exponentialRampToValueAtTime(90, tt + 0.05);
    g.gain.setValueAtTime(0.001, tt);
    g.gain.exponentialRampToValueAtTime(0.07, tt + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, tt + 0.07);
    o.connect(g).connect(ctx.destination);
    o.start(tt); o.stop(tt + 0.09);
  }
}

// Лакание воды
function playLap() {
  const ctx = ensureCtx(), t = ctx.currentTime;
  const len = Math.floor(ctx.sampleRate * 0.12);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 2;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.09, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
  src.connect(bp).connect(g).connect(ctx.destination);
  src.start(t); src.stop(t + 0.13);
}

// Всплеск воды
function playSplash() {
  const ctx = ensureCtx(), t = ctx.currentTime;
  const len = Math.floor(ctx.sampleRate * 0.5);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.5);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3000;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.12, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
  src.connect(lp).connect(g).connect(ctx.destination);
  src.start(t); src.stop(t + 0.55);
}

function canAct() {
  if (S.sleeping) { thought('Тсс… я сплю 💤'); return false; }
  if (T.busy) return false;
  if (T.anim === 'eat' || T.anim === 'wash' || T.anim === 'meow' || T.anim === 'hiss' || T.anim === 'drink') return false;
  return true;
}

/* ===== Действия ===== */
function toggleFood() {
  if (S.sleeping) { thought('Тсс… я сплю 💤'); return; }
  const m = $('foodMenu');
  const opening = !m.classList.contains('open');
  closePanels('foodMenu');
  if (opening) m.classList.add('open');
  syncPanelBtns();
}

const FOODS = {
  fish: { add: 30, mood: 8, emoji: '🐟', say: 'Ням-ням! Вкусная рыбка! 😻' },
  milk: { add: 15, mood: 4, emoji: '🥛', say: 'Молочко… как приятно! 😻' },
  candy: { add: 10, mood: 12, emoji: '🍬', say: 'Лакомство! Люблю тебя! 😻' }
};

function feed(kind) {
  if (!canAct()) return;
  const f = FOODS[kind];
  if (!f) return;
  if (S.hunger >= 98) { thought('Я не голоден, спасибо! 🐱'); return; }
  closePanels('foodMenu');
  syncPanelBtns();
  const bx = T.bowl.position.x, bz = T.bowl.position.z;
  thought('Иду к миске! 🍽️');
  moveTo(bx, bz - 0.72, function () {
    T.cat.root.rotation.y = 0;
    if (T.foodMesh) { T.foodMesh.visible = true; T.foodMesh.position.set(bx, 0.22, bz); }
    setAnim('eat');
    setExpression('eat');
    thought(f.say);
    spawnParticle(f.emoji, new THREE.Vector3(bx, 0.7, bz), { vel: new THREE.Vector3(0, 0.5, 0), life: 1.4, size: 0.45 });
    playChew();
    let n = 0;
    const chew = setInterval(function () {
      if (T.anim !== 'eat' || n++ > 5) { clearInterval(chew); return; }
      playChew();
    }, 400);
    S.hunger = clamp(S.hunger + f.add, 0, 100);
    S.mood = clamp(S.mood + f.mood, 0, 100);
    addCare(5);
    if (kind === 'fish') { S.fish++; unlock('first_fish'); }
    updateUI(); save(); cloudMarkDirty();
    // После еды — попить из поилки
    setTimeout(function () {
      if (S.sleeping) { T.busy = false; return; }
      const wx = T.waterBowl.position.x, wz = T.waterBowl.position.z;
      moveTo(wx, wz - 0.68, function () {
        T.cat.root.rotation.y = 0;
        setAnim('drink');
        setExpression('drink');
        thought('Буль-буль… 💧');
        playLap();
        const lap = setInterval(function () {
          if (T.anim !== 'drink') { clearInterval(lap); return; }
          playLap();
        }, 550);
        setTimeout(function () { clearInterval(lap); T.busy = false; }, 2100);
      });
    }, 2800);
  });
}

/* Мини-игра: лови клубок */
let playLeft = 0, playCaught = 0, playTimer = null;

function startPlay() {
  if (!canAct()) return;
  if (S.energy < 15) { thought('Я слишком устал… дай поспать 💤'); setAnim('sad'); setExpression('sad'); return; }
  playLeft = 20;
  playCaught = 0;
  T.walkTarget = null;
  T.busy = false;
  T.pounce = 0;
  T.yarn.visible = true;
  T.yarnActive = true;
  T.yarn.position.set(-1.9, 0.28, 1.3);
  T.yarnVel.set(1.3, 0.9);
  setAnim('play');
  setExpression('happy');
  thought('Лови клубок! Кликай по нему! 🧶');
  $('btnPlay').disabled = true;
  playTimer = setInterval(function () {
    playLeft--;
    if (playLeft <= 0) endPlay();
  }, 1000);
}

function onYarnClicked() {
  if (!T.yarnActive) return;
  playCaught++;
  playPop();
  T.pounce = 0.45; // Барсик прыгает на клубок
  // Клубок отскакивает от котика в сторону
  const ax = T.yarn.position.x - T.cat.root.position.x;
  const az = T.yarn.position.z - T.cat.root.position.z;
  const al = Math.hypot(ax, az) || 1;
  T.yarnVel.set((ax / al) * 2.4 + (Math.random() - 0.5), (az / al) * 2.4 + (Math.random() - 0.5));
  spawnParticle('💖', T.yarn.position.clone().add(new THREE.Vector3(0, 0.4, 0)), { life: 1, size: 0.4 });
  spawnParticle('🐾', T.cat.root.position.clone().add(new THREE.Vector3(0, 1.0, 0.5)), { vel: new THREE.Vector3(0, 1.2, 0.4), life: 0.7, size: 0.3 });
  setAnim('play');
  thought(['Хватай! 🐾', 'Мур! Ещё! 🧶', 'Попался! 😻', 'Быстрее! 🎉'][playCaught % 4]);
  if (playCaught >= 5) { endPlay(true); return; }
}

function endPlay(win) {
  clearInterval(playTimer);
  T.yarnActive = false;
  T.yarn.visible = false;
  T.pounce = 0;
  $('btnPlay').disabled = false;
  S.games++;
  S.energy = clamp(S.energy - 12, 0, 100);
  S.mood = clamp(S.mood + (win ? 18 : 8 + playCaught * 2), 0, 100);
  S.hunger = clamp(S.hunger - 4, 0, 100);
  addCare(win ? 15 : 5 + playCaught);
  if (S.games >= 10) unlock('games_10');
  if (win) { setAnim('meow'); setExpression('happy'); }
  else { setIdleFromGame(); setExpression('open'); }
  thought(win ? 'Ура! Мы поймали все клубочки! 😻🎉' : 'Ещё поиграем? 🧶');
  playMeow();
  updateUI();
  save();
  cloudMarkDirty();
}
T.onYarnClick = onYarnClicked;

/* Погладить */
function petCat(n) {
  if (!canAct()) return;
  S.mood = clamp(S.mood + 6 * n, 0, 100);
  addCare(3);
  setAnim('purr');
  setExpression('happy');
  playPurr();
  thought(['Мур-мур-мур… 😻', 'Как приятно! 💖', 'Ещё-ещё! 🥰', 'Ты лучший! 💗'][Math.floor(Math.random() * 4)]);
  for (let i = 0; i < 3; i++) {
    spawnParticle('💖', new THREE.Vector3((Math.random() - 0.5) * 1.2, 2.4 + i * 0.2, 0.5), {
      vel: new THREE.Vector3(0, 0.7, 0), life: 1.3, size: 0.35
    });
  }
  clearTimeout(petCat._t);
  petCat._t = setTimeout(function () {
    if (T.anim === 'purr') { setAnim('idle'); setExpression('open'); }
  }, 2500);
  updateUI();
  save();
  cloudMarkDirty();
}

/* Помыть — котик идёт в ванну */
function washCat() {
  if (!canAct()) return;
  const tx = T.tub.position.x, tz = T.tub.position.z;
  thought('Иду купаться! 🛁');
  moveTo(tx, tz, function () {
    T.cat.root.position.set(tx, 0, tz);
    T.cat.root.rotation.y = 0;
    setAnim('wash');
    setExpression('angry');
    playSplash();
    thought('Мяу! Только не вода! 😾');
    S.clean = clamp(S.clean + 40, 0, 100);
    S.mood = clamp(S.mood - 4, 0, 100); // сначала не очень нравится
    addCare(6);
    if (S.clean >= 100) unlock('clean');
    updateUI(); save(); cloudMarkDirty();
    setTimeout(function () {
      if (S.sleeping) { T.busy = false; return; }
      setExpression('happy');
      S.mood = clamp(S.mood + 10, 0, 100);
      thought('Теперь я чистый и красивый! 😻✨');
      updateUI(); save(); cloudMarkDirty();
      // Вылезти из ванны
      moveTo(tx + 1.8, tz, function () {
        setExpression('open');
        T.busy = false;
      });
    }, 2600);
  });
}

/* Сон */
function toggleSleep() {
  S.sleeping = !S.sleeping;
  const btn = $('btnSleep');
  if (S.sleeping) {
    setAnim('sleep');
    setExpression('closed');
    $('nightVeil').classList.add('on');
    btn.classList.add('sleeping');
    btn.textContent = '☀️ Разбудить';
    thought('Спокойной ночи… 💤');
    ['btnFeed', 'btnPlay', 'btnPet', 'btnWash'].forEach(function (id) { $(id).disabled = true; });
  } else {
    setAnim('idle');
    setExpression('open');
    $('nightVeil').classList.remove('on');
    btn.classList.remove('sleeping');
    btn.textContent = '💤 Спать';
    thought('Доброе утро! Мяу! ☀️');
    playMeow();
    ['btnFeed', 'btnPlay', 'btnPet', 'btnWash'].forEach(function (id) { $(id).disabled = false; });
  }
  save();
  cloudMarkDirty();
}

/* ===== Магазин аксессуаров ===== */
const SHOP = [
  { id: 'crown', ic: '👑', nm: 'Корона', price: 0 },
  { id: 'bow', ic: '🎀', nm: 'Бантик', price: 30 },
  { id: 'glasses', ic: '🕶️', nm: 'Очки', price: 60 },
  { id: 'scarf', ic: '🧣', nm: 'Шарфик', price: 80 },
  { id: 'tophat', ic: '🎩', nm: 'Цилиндр', price: 120 },
  { id: 'horn', ic: '🦄', nm: 'Рог единорога', price: 200 },
  { id: 'wings', ic: '👼', nm: 'Крылья', price: 350 }
];

function isOwned(id) { return S.owned.indexOf(id) >= 0; }
function isWorn(id) { return S.worn.indexOf(id) >= 0; }

function toggleShop(ev) {
  if (ev) ev.stopPropagation();
  const p = $('shopPanel');
  closePanels('shopPanel');
  if (!p.classList.contains('open')) { renderShop(); p.classList.add('open'); syncPanelBtns(); }
  else { p.classList.remove('open'); syncPanelBtns(); }
}

function closePanels(except) {
  ['foodMenu', 'shopPanel', 'musicPanel', 'roomPanel'].forEach(function (id) {
    if (id !== except) $(id).classList.remove('open');
  });
}

function syncPanelBtns() {
  const s = $('btnShop'), m = $('btnMusic'), r = $('btnRoom');
  if (s) s.classList.toggle('shop-on', $('shopPanel').classList.contains('open'));
  if (m) m.classList.toggle('music-on', $('musicPanel').classList.contains('open'));
  if (r) r.classList.toggle('room-on', $('roomPanel').classList.contains('open'));
}

function renderShop() {
  $('shopCoins').textContent = 'Очков заботы: ' + S.care;
  const grid = $('shopGrid');
  grid.innerHTML = '';
  SHOP.forEach(function (it) {
    const owned = isOwned(it.id);
    const worn = isWorn(it.id);
    const card = document.createElement('div');
    card.className = 'shop-item';
    let btn;
    if (!owned) {
      const can = S.care >= it.price;
      btn = '<button ' + (can ? '' : 'disabled ') + 'onclick="buyItem(\'' + it.id + '\')">' +
        (can ? 'Купить' : 'Нужно ' + (it.price - Math.floor(S.care)) + ' 🪙') + '</button>';
    } else {
      btn = '<button class="' + (worn ? 'worn' : '') + '" onclick="toggleWear(\'' + it.id + '\')">' +
        (worn ? '✓ Надето' : 'Надеть') + '</button>';
    }
    card.innerHTML = '<div class="ic">' + it.ic + '</div><div class="nm">' + it.nm +
      '</div><div class="pr">' + (it.price > 0 ? it.price + ' 🪙' : 'бесплатно') + '</div>' + btn;
    grid.appendChild(card);
  });
}

function buyItem(id) {
  const it = SHOP.filter(function (x) { return x.id === id; })[0];
  if (!it || isOwned(id)) return;
  if (S.care < it.price) { toast('Не хватает очков заботы 🪙'); return; }
  S.care -= it.price;
  S.owned.push(id);
  S.worn.push(id);
  setAccessory(id, true);
  playPop();
  spawnParticle('🎉', new THREE.Vector3(0, 2.6, 0.6), { vel: new THREE.Vector3(0, 1.2, 0), life: 1.6, size: 0.5 });
  thought('Ураа! Обновка — ' + it.ic + ' ' + it.nm + '!');
  toast('🛍️ Куплено: ' + it.ic + ' ' + it.nm);
  if (S.owned.length >= 3) unlock('fashion');
  updateUI();
  renderShop();
  save();
  cloudMarkDirty();
}

function toggleWear(id) {
  if (!isOwned(id)) return;
  const i = S.worn.indexOf(id);
  if (i >= 0) { S.worn.splice(i, 1); setAccessory(id, false); }
  else { S.worn.push(id); setAccessory(id, true); }
  playPop();
  renderShop();
  save();
  cloudMarkDirty();
}

/* ===== Панель музыки ===== */
function toggleMusicPanel(ev) {
  if (ev) ev.stopPropagation();
  const p = $('musicPanel');
  closePanels('musicPanel');
  const opening = !p.classList.contains('open');
  if (opening) p.classList.add('open'); else p.classList.remove('open');
  syncPanelBtns();
  if (opening && typeof updateMusicBtn === 'function') updateMusicBtn();
}

/* Включаем/выключаем музыку по клику в любом месте при первом взаимодействии */
let musicGestureBound = false;
function bindMusicGesture() {
  if (musicGestureBound) return;
  musicGestureBound = true;
  window.addEventListener('pointerdown', function once() {
    if (S.musicOn && !Music.on) {
      if (Music.mode === 'midi' && (!Music.midi || !Music.midi.length)) {
        loadMidiSafe();
      } else {
        startMusic();
        updateMusicBtn();
      }
    }
    window.removeEventListener('pointerdown', once);
  });
}

function loadMidiSafe() {
  loadMidi('barbie_meow.mid').then(function (n) {
    toast('🎹 MIDI загружен: ' + n + ' нот');
    startMusic();
    updateMusicBtn();
  }).catch(function () {
    toast('MIDI недоступен — включил синтезатор');
    Music.mode = 'synth';
    startMusic();
    updateMusicBtn();
  });
}

/* ===== Интерьер ===== */
function toggleRoomPanel(ev) {
  if (ev) ev.stopPropagation();
  const p = $('roomPanel');
  closePanels('roomPanel');
  const opening = !p.classList.contains('open');
  if (opening) { updateRoomBtns(); p.classList.add('open'); }
  else p.classList.remove('open');
  syncPanelBtns();
}

function setRoom(style, ev) {
  if (ev) ev.stopPropagation();
  S.roomStyle = style;
  buildRoom(style);
  applyAccessories(S.worn);
  updateRoomBtns();
  playPop();
  thought(style === 'paradise' ? 'Как тут райски! ☁️😇✨' : 'Снова мой розовый уголок 💗');
  save();
  cloudMarkDirty();
}

function updateRoomBtns() {
  const a = $('roomBarbie'), b = $('roomParadise');
  if (a) a.classList.toggle('sel', S.roomStyle === 'barbie');
  if (b) b.classList.toggle('sel', S.roomStyle === 'paradise');
}

/* ===== Микрофон: погладить голосом ===== */
const mic = { on: false, analyser: null, stream: null, timeData: null, freqData: null, raf: null };

function toggleMic(ev) {
  if (ev) ev.stopPropagation();
  const btn = $('btnMic'), st = $('micStatus');
  if (mic.on) {
    stopMic();
    btn.textContent = '🎤 Голос';
    btn.classList.remove('listening');
    st.textContent = '🎤 Голос: выключен';
    return;
  }
  navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }
  }).then(function (stream) {
    mic.stream = stream;
    const ctx = ensureCtx();
    const src = ctx.createMediaStreamSource(stream);
    const an = ctx.createAnalyser();
    an.fftSize = 2048;
    an.smoothingTimeConstant = 0.45;
    src.connect(an);
    mic.analyser = an;
    mic.timeData = new Float32Array(an.fftSize);
    mic.freqData = new Uint8Array(an.frequencyBinCount);
    mic.on = true;
    btn.textContent = '🎤 Слушаю…';
    btn.classList.add('listening');
    st.textContent = '🎤 Погуди — котик замурчит!';
    thought('Я слышу тебя! Погуди низко 😻');
    micLoop();
  }).catch(function () {
    st.textContent = '❌ Нет доступа к микрофону';
  });
}

function stopMic() {
  mic.on = false;
  if (mic.raf) cancelAnimationFrame(mic.raf);
  if (mic.stream) { mic.stream.getTracks().forEach(function (t) { t.stop(); }); mic.stream = null; }
  mic.analyser = null;
}

function bandAvg(fd, sr, fft, f1, f2) {
  const hz = sr / fft;
  const i1 = Math.max(1, Math.floor(f1 / hz));
  const i2 = Math.min(fd.length - 1, Math.ceil(f2 / hz));
  let s = 0, n = 0;
  for (let i = i1; i <= i2; i++) { s += fd[i]; n++; }
  return n ? s / n : 0;
}

function micLoop() {
  if (!mic.on) return;
  mic.raf = requestAnimationFrame(micLoop);
  const an = mic.analyser;
  an.getFloatTimeDomainData(mic.timeData);
  an.getByteFrequencyData(mic.freqData);
  let sum = 0;
  for (let i = 0; i < mic.timeData.length; i++) sum += mic.timeData[i] * mic.timeData[i];
  const rms = Math.sqrt(sum / mic.timeData.length);
  if (rms < 0.015) {
    if (T.anim === 'purr' && Math.random() < 0.02) { setAnim('idle'); setExpression('open'); }
    return;
  }
  const low = bandAvg(mic.freqData, snd.ctx.sampleRate, an.fftSize, 70, 250);
  const mid = bandAvg(mic.freqData, snd.ctx.sampleRate, an.fftSize, 250, 900);
  const high = bandAvg(mic.freqData, snd.ctx.sampleRate, an.fftSize, 900, 4000);
  if (S.sleeping) {
    if (rms > 0.12) { toggleSleep(); thought('Мяу! Кто разбудил? 😾'); playHiss(); }
    return;
  }
  if (rms > 0.16 || (high > mid * 1.3 && rms > 0.05)) {
    if (T.anim !== 'hiss') { setAnim('hiss'); setExpression('angry'); playHiss(); }
  } else if (low > mid * 1.12) {
    if (T.anim !== 'purr') {
      setAnim('purr'); setExpression('happy'); playPurr();
      S.mood = clamp(S.mood + 4, 0, 100);
      addCare(2);
      updateUI();
    }
  } else {
    if (T.anim !== 'meow') { setAnim('meow'); setExpression('meow'); playMeow(); }
  }
}

/* ===== Жизнь: затухание шкал и сигналы ===== */
function tick() {
  if (!S.sleeping) {
    S.hunger = clamp(S.hunger - 0.18, 0, 100);
    S.clean = clamp(S.clean - 0.12, 0, 100);
    S.energy = clamp(S.energy - 0.08, 0, 100);
    let moodDrop = 0.1;
    if (S.hunger < 30) moodDrop += 0.25;
    if (S.clean < 25) moodDrop += 0.15;
    if (S.energy < 20) moodDrop += 0.1;
    S.mood = clamp(S.mood - moodDrop, 0, 100);
  } else {
    S.energy = clamp(S.energy + 1.2, 0, 100);
    S.hunger = clamp(S.hunger - 0.1, 0, 100);
    if (S.energy >= 100) {
      toggleSleep();
      thought('Я выспался! Мур! ☀️');
    }
  }
  autoSignals();
  updateUI();
  save();
}

function autoSignals() {
  if (S.sleeping) return;
  // Подсказка для мимики: котик сам часто меняет выражение, а шкалы лишь задают тон
  if (S.hunger < 30 || S.energy < 20 || S.mood < 30) T.bias = 'sad';
  else if (S.mood > 70 && S.hunger > 45 && S.energy > 30) T.bias = 'happy';
  else T.bias = 'open';

  // Редкие просьбы-сообщения, а не каждый тик
  if (Math.random() > 0.45) return;
  if (S.hunger < 30) thought('Мяу… я голодный! Покорми 🐟');
  else if (S.clean < 22) thought('Я испачкался… помой меня 🛁');
  else if (S.energy < 18) thought('Так устал… уложи спать 💤');
  else if (S.mood < 30) thought('Мне грустно… погладь или поиграй 🥺');
  else if (S.hunger < 50) thought('Хочу кушать… 🐟');
  else if (S.mood > 80) thought(['Мур-мур! 😻', 'Игривое настроение! 🧶', 'Обожаю тебя! 💖'][Math.floor(Math.random() * 3)]);
}

/* Клик по котику = погладить */
T.onCatClick = function () { petCat(1); };

/* Котик иногда сам мяукает/мурчит, когда меняет мимику */
T.onIdleMood = function (mood) {
  if (S.sleeping) return;
  if (mood === 'meow' && Math.random() < 0.3) playMeow();
  else if (mood === 'happy' && Math.random() < 0.2) playPurr();
};

/* Экспорт для onclick в HTML */
window.toggleFood = toggleFood;
window.feed = feed;
window.startPlay = startPlay;
window.petCat = petCat;
window.washCat = washCat;
window.toggleSleep = toggleSleep;
window.toggleMic = toggleMic;
window.toggleShop = toggleShop;
window.toggleMusicPanel = toggleMusicPanel;
window.buyItem = buyItem;
window.toggleWear = toggleWear;
window.toggleRoomPanel = toggleRoomPanel;
window.setRoom = setRoom;

/* Запуск */
load();
if (ageDays() >= 7) unlock('week');
init3D($('scene'));
applyAccessories(S.worn);
buildRoom(S.roomStyle || 'barbie');
updateRoomBtns();
Music.mode = S.musicMode || 'synth';
updateMusicBtn();
bindMusicGesture();
setExpression('open');
updateUI();
setInterval(tick, 4000);
setInterval(save, 10000);
cloudLoad(); // облако — source of truth (после init3D)
setInterval(function () { cloudFlush(false); }, CLOUD_SNAPSHOT); // снапшот раз в минуту
window.addEventListener('online', function () { cloudFlush(false); }); // дозалив после оффлайна
window.addEventListener('pagehide', function () { save(); cloudFlush(true, true); stopMic(); });
window.addEventListener('beforeunload', function () { save(); cloudFlush(true, true); stopMic(); });

// Приветствие
setTimeout(function () {
  if (S.care === 0) {
    thought('Привет! Я Барсик! Позаботься обо мне 🐱💖');
  } else {
    thought('Мур! С возвращением! 😻');
  }
}, 600);
