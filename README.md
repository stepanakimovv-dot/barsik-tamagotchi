# 🐱 Cat Program City

Интерактивный проект с милыми котиками в розовом стиле барби 💖 — на **Next.js 14 (App Router)**
с интеграцией **Supabase** (Auth + БД) и **Stripe** (оплата).

## Возможности

### 🎤 Эмо-котик и галерея (`/gallery`)
Котик слушает микрофон и меняет мордочку:
- 😴 тишина → сон, 😻 низкий гул → мурчание, 🐱 обычный голос → мяу, 😾 свист/крик → шипение.

Плюс галерея из 4 котиков (Барсик 👑, Луна 🌙, Мурка 💖, Тимофей 🐢) и переключатели фона.

### 📟 Тамагочи Барсик, 3D (`/tamagotchi`, премиум)
3D-тамагочи на Three.js r128 — **доступен только с премиум-доступом** (серверный гейтинг; без оплаты
показывается заглушка с кнопкой оплаты, сцена и её скрипты клиенту не отправляются):
- **4 шкалы**: 🍖 сытость, 😸 настроение, ⚡ энергия, 🧼 чистота; уровни дружбы и достижения
- **Действия**: покормить (🐟/🥛/🍬, котик идёт к миске и пьёт), поиграть в «лови клубок», погладить
  (кликом или голосом), помыть (идёт в ванну), уложить спать
- **🛍️ Магазин аксессуаров** (корона 👑 сразу, бантик 🎀, очки 🕶️, шарфик 🧣, цилиндр 🎩, рог 🦄, крылья 👼)
- **🏠 Интерьеры**: «💗 Розовая мечта» и «☁️✨ Рай»
- **🎵 Музыка**: синтезатор Web Audio или MIDI (`public/barbie_meow.mid`)
- **Микрофон**: погуди — мурчит, свистни — шипит; **сохранение** прогресса в localStorage по пользователю

### 💳 Оплата и премиум
Stripe Checkout (test mode) → вебхук пишет платёж в Supabase → премиум-доступ проверяется на сервере.

## Стек
- Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS
- Supabase (Auth + Postgres) через `@supabase/ssr` (cookie-сессии)
- Stripe (`stripe` + `@stripe/stripe-js`), Three.js r128 (глобальный скрипт из `/public/lib`)

## Запуск
```bash
npm install
npm run dev      # http://localhost:3000
```
Прочее: `npm run build`, `npm run start`, `npm run lint`.

### Переменные окружения (`.env.local`)
| Переменная | Назначение |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | URL проекта Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon/publishable ключ (клиент) |
| `SUPABASE_SERVICE_ROLE_KEY` | secret/service-role ключ — **только сервер**, вебхук пишет платежи |
| `STRIPE_SECRET_KEY` | секретный ключ Stripe (test) |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | публикуемый ключ Stripe |
| `STRIPE_WEBHOOK_SECRET` | секрет вебхука (`stripe listen`) |

## Маршруты
| Маршрут | Назначение | Доступ |
|---|---|---|
| `/` | Главная: кнопка оплаты | по сессии |
| `/login`, `/register` | Вход и регистрация (email/пароль, подтверждение email) | публично |
| `/gallery` | Эмо-котик + галерея | по сессии |
| `/tamagotchi` | 3D-тамагочи | по сессии + премиум (иначе заглушка) |
| `/success`, `/cancel` | Итог оплаты | публично |
| `/api/auth/callback` | Подтверждение email (`exchangeCodeForSession`) | публично |
| `/api/stripe/checkout` | Создание Checkout Session | по сессии (401) |
| `/api/stripe/webhook` | Приём событий Stripe (подпись, идемпотентность) | подпись Stripe |

Доступ к защищённым маршрутам проверяет `src/middleware.ts` (неавторизованных редиректит на `/login`).

## База данных
Миграция `supabase/migrations/20261219000000_init_payments.sql` создаёт `public.payments` и
`public.stripe_events` (RLS: пользователь видит только свои платежи). Выполнить в Supabase SQL Editor.

## Структура
```
src/app        маршруты (pages) и API-роуты
src/components UI: site-header, logout-button, emo-cat/, tamagotchi/
src/lib        supabase (client/server/middleware/admin/payments), stripe (server/webhook/access/prices)
src/middleware защита маршрутов
public/js, public/lib, public/barbie_meow.mid  статика тамагочи (Three.js и скрипты)
supabase/migrations  SQL-миграции
```

## Примечания
- Микрофон и загрузка MIDI требуют `http://localhost` или `https` (не `file:///`). Если MIDI недоступен,
  музыка переключается на синтезатор.
- 3D-тамагочи грузится полной навигацией (скрипты инициализируются один раз на документ) и занимает
  весь экран; возврат — по ссылке «← Галерея котиков».
- Three.js грузится только на `/tamagotchi` и не попадает в бандл приложения.
