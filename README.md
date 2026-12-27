# 🐱 Cat Program City

Интерактивный проект с милыми котиками в розовом стиле барби 💖 — на **Next.js 14 (App Router)**
с интеграцией **Supabase** (Auth + БД) и **ЮKassa** (оплата).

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
Оплата через ЮKassa: сервер создаёт платёж по ключу товара из каталога
(`src/lib/payments/prices.ts`), пользователь платит на странице ЮKassa, вебхук перепроверяет платёж
через API, пишет его в Supabase и выдаёт доступ. Премиум-доступ проверяется на сервере.

На `/support` есть кнопки разового доната через ЮKassa (100 / 300 / 500 ₽) и блок внешних сервисов
(ссылки задаются в `src/lib/site/donations.ts`).

## Стек
- Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS
- Supabase (Auth + Postgres) через `@supabase/ssr` (cookie-сессии)
- ЮKassa API v3 (REST через `fetch`, без SDK), Three.js r128 (глобальный скрипт из `/public/lib`)

## Запуск
```bash
npm install
npm run dev      # http://localhost:3000
```
Прочее: `npm run build`, `npm run start`, `npm run lint`, `npm test`.

### Переменные окружения (`.env.local`)
| Переменная | Назначение |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | URL проекта Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon/publishable ключ (клиент) |
| `SUPABASE_SERVICE_ROLE_KEY` | secret/service-role ключ — **только сервер**, вебхук пишет платежи |
| `YOOKASSA_SHOP_ID` | идентификатор магазина ЮKassa (shopId) |
| `YOOKASSA_SECRET_KEY` | секретный ключ ЮKassa — **только сервер** |

Те же переменные нужно добавить в Vercel (Production и Preview). Без ключей ЮKassa сайт
запускается, но `/api/payments/checkout` отвечает `503`.

В кабинете ЮKassa включите HTTP-уведомления на
`https://<ваш-домен>/api/payments/yookassa/webhook` для событий `payment.succeeded` и `payment.canceled`.

## Маршруты
| Маршрут | Назначение | Доступ |
|---|---|---|
| `/` | Главная | по сессии |
| `/login`, `/register` | Вход и регистрация (email/пароль, подтверждение email) | публично |
| `/gallery` | Эмо-котик + галерея | по сессии |
| `/tamagotchi` | 3D-тамагочи | по сессии + премиум (иначе заглушка) |
| `/support` | Донаты через ЮKassa и внешние сервисы | публично |
| `/success`, `/cancel` | Итог оплаты (проверка платежа через API ЮKassa) | публично |
| `/api/auth/callback` | Подтверждение email (`exchangeCodeForSession`) | публично |
| `/api/payments/checkout` | Создание платежа ЮKassa по `priceKey` | по сессии (401) |
| `/api/payments/yookassa/webhook` | Приём HTTP-уведомлений ЮKassa (перепроверка через API, идемпотентность) | публично, проверка через API |

Доступ к защищённым маршрутам проверяет `src/middleware.ts` (неавторизованных редиректит на `/login`).

## База данных
Миграции лежат в `supabase/migrations/` и выполняются в Supabase SQL Editor по порядку:
- `20261219000000_init_payments.sql` — `public.payments` и `public.stripe_events` (легаси-контур, не удаляется);
- `20261222000000_entitlements.sql` — `public.entitlements` (доступы);
- `20261228000000_yookassa_payments.sql` — колонка `payments.provider` и журнал `public.payment_events`
  для идемпотентной обработки уведомлений ЮKassa.

## Структура
```
src/app        маршруты (pages) и API-роуты
src/components UI: site-header, logout-button, emo-cat/, tamagotchi/, site/DonationButtons
src/lib        supabase (client/server/middleware/admin/entitlements/payments),
               payments (prices/yookassa/webhook/access/checkout-client), site/donations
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
- Вебхук ЮKassa не имеет подписи, поэтому статус, сумма, валюта и metadata всегда перепроверяются
  запросом `GET /v3/payments/{id}`; тело уведомления используется только как повод взять id платежа.
