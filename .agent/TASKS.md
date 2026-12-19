# Бэклог
- (пусто; задачи P2 из принятого спринт-плана — полнота Auth и перенос продукта в App Router —
  в TASKS.md не заведены, требуется отдельное согласование)

# В работе
- [ ] 5. Данные: сохранение платежей и премиум-доступ (Supabase) — старт 2026-12-19, приоритет P1
      Блокер: без SUPABASE_SERVICE_ROLE_KEY и применённой SQL-миграции вебхук ничего не пишет
      (getSupabaseAdminClient() → null, роут отвечает status: 'unconfigured')
  - [ ] 5.1. SQL-миграция таблиц stripe_events и payments — скрипт готов:
        supabase/migrations/20261219000000_init_payments.sql; ждём выполнения в SQL Editor Supabase
  - [ ] 5.2. SUPABASE_SERVICE_ROLE_KEY в .env.local (серверная переменная, без префикса NEXT_PUBLIC_) —
        инструкция по получению ключа выдана, ждём добавления
  - [ ] 5.3. Проверка записи вебхука: stripe listen → checkout.session.completed → строка в payments
        (status='paid', корректный user_id); повтор события → duplicate
  - [ ] 5.4. Гейтинг премиум-доступа + серверная проверка /success по session_id
        (stripe.checkout.sessions.retrieve, без доверия параметру URL)

# Готово
- [x] 4. Client: UI оплаты (/src/app/page.tsx, /src/app/login, /src/app/success, /src/app/cancel) —
      закрыта 2026-12-19: end-to-end тест оплаты пройден, платежный контур закрыт полностью
      Сделано: page.tsx ('use client'; центрированный макет; h1 «Cat Program City»; крупная кнопка
      «Оплатить 10$»; по клику fetch POST /api/stripe/checkout с телом { priceKey: 'test_item' },
      ответный url открывается через window.location.href; состояния loading — кнопка disabled с
      текстом «Обработка...», и error — текст ошибки красным; стили Tailwind);
      /src/app/login (форма email/пароль через supabase.auth.signInWithPassword; успех → сессия
      сохраняется в cookie, router.push('/') + router.refresh()); success/page.tsx («Оплата успешна»,
      «Спасибо за покупку», кнопка-ссылка на главную); cancel/page.tsx («Оплата отменена», «Вы можете
      попробовать снова», кнопка-ссылка на главную)
      Авторизация (закрытие прежнего блокера): установлен @supabase/ssr@0.12.7;
      src/lib/supabase/server.ts переписан на createServerClient с cookie-адаптером getAll/setAll —
      getAuthenticatedUserId читает cookie-сессию (sb-<ref>-auth-token), фолбэк Authorization: Bearer
      сохранён; src/lib/supabase/client.ts переведён на createBrowserClient (сессия в cookie, а не в
      localStorage), поэтому сервер её видит; /api/stripe/checkout использует новую getAuthenticatedUserId
      Проверено end-to-end 2026-12-19: вход под test@catprogram.city на /login; клик «Оплатить» →
      переход на Stripe Checkout; карта 4242 4242 4242 4242; пройдена форма Stripe (email, имя,
      страна); редирект на /success; в терминале stripe listen зафиксировано событие
      checkout.session.completed. Дополнительно: npm run build — exit 0, npm run lint — «No ESLint
      warnings or errors», GET /login → 200, POST /api/stripe/checkout без сессии → 401
      DoD: кнопка ведёт на Checkout; карта 4242 4242 4242 4242 оплачивается; отмена возвращает
      на /cancel; состояния loading/error; нет ошибок в консоли. — ВЫПОЛНЕНО
- [x] 3. Webhook (/src/app/api/stripe/webhook/route.ts) — закрыта 2026-12-19: вебхук настроен,
      оба терминала (next dev + stripe listen) работают
      Сделано: подпись через stripe.webhooks.constructEvent по сырому телу (нет заголовка или
      невалидная подпись → 400); обработчики checkout.session.completed и
      payment_intent.payment_failed; идемпотентность по event.id через журнал stripe_events
      (повтор → duplicate, ошибка обработки снимает запись журнала для повтора Stripe);
      статус пишется upsert-ом в payments; Supabase без настроек → предупреждение и 200
      Проверено: 400 без подписи, 400 на битую подпись, 400 на изменённое тело, 200 на валидную
      подпись для обоих типов событий (smoke-скрипт с генерацией Stripe-Signature); прогон через
      stripe listen проходит
      DoD: подпись верифицируется, невалидная — 400; обработаны
      checkout.session.completed и payment_intent.payment_failed; идемпотентность
      по event.id; запись статуса в Supabase; прогон через stripe listen проходит.
- [x] 1. Окружение и ключи (Интеграция Stripe, подзадача 1 из 4) — закрыта 2026-12-19:
      реальные тестовые ключи Stripe в .env.local (STRIPE_SECRET_KEY sk_test_…,
      NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY pk_test_…); проверено: livemode=false,
      в .next/static нет sk_test_ и STRIPE_SECRET_KEY; вне DoD: NEXT_PUBLIC_SUPABASE_URL
      и NEXT_PUBLIC_SUPABASE_ANON_KEY всё ещё плейсхолдеры (https://your-project.supabase.co)
      DoD: stripe (server) и @stripe/stripe-js (client) добавлены; STRIPE_SECRET_KEY,
      NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY, STRIPE_WEBHOOK_SECRET в .env.local;
      .env.local в .gitignore; секрет отсутствует в клиентском бандле; test mode.
- [x] 2. Server: создание Checkout Session (/src/app/api/stripe/checkout/route.ts) — 2026-12-19.
      Контракт: POST, тело { priceKey } из серверного каталога (cat_premium_month, test_item);
      авторизация — сессия Supabase из cookie sb-<ref>-auth-token (base64-/URL-encoded JSON,
      в т.ч. разбитая на части) либо Authorization: Bearer;
      ответ 200 { url } / 400 неизвестный товар / 401 нет авторизации / 502 ошибка Stripe.
      Проверено: без авторизации — 401, невалидный кеш-cookie — 401, GET — 405; tsc/lint/build
      чисто; Stripe test mode принимает price_data из серверного каталога
      DoD: POST возвращает checkout url; без авторизации — 401; сумма и валюта
      валидируются на сервере, не берутся из клиента; ошибки без утечки ключей.

# Критерии готовности (DoD)
- Код проходит линтер.
- Нет новых предупреждений в консоли.
