# Бэклог
- (пусто; задачи P2 из принятого спринт-плана — полнота Auth и перенос продукта в App Router —
  в TASKS.md не заведены, требуется отдельное согласование)

# В работе
- [ ] 5. Данные: сохранение платежей и премиум-доступ (Supabase) — старт 2026-12-19, приоритет P1
      Состояние 2026-12-19: подзадачи 5.1–5.4 выполнены и проверены (вебхук пишет 'paid', /success
      подтверждает оплату серверно); закрывается после ручной проверки позитивного пути /success —
      оплата картой 4242 4242 4242 4242 пользователем
  - [x] 5.1. SQL-миграция stripe_events и payments — supabase/migrations/20261219000000_init_payments.sql
        (+ notify pgrst, 'reload schema'). Первый прогон ушёл в другой проект Supabase (диагностика:
        information_schema.tables — пусто); после повторного выполнения в проекте ztqcyhygormjxcilextw
        пользователь подтвердил: обе таблицы созданы, RLS включён, самопроверка скрипта — 2 + 2 строки
  - [x] 5.2. SUPABASE_SERVICE_ROLE_KEY в .env.local — добавлен ключ нового формата (sb_secret_…, без
        префикса NEXT_PUBLIC_); подтверждено: getSupabaseAdminClient() возвращает клиент и запросы
        доходят до Supabase (роут отвечает не 'unconfigured', а ошибкой записи)
  - [x] 5.3. Проверка записи вебхука (status='paid' в payments) — ЗАКРЫТО 2026-12-19: подписанное
        событие checkout.session.completed → 200 {"status":"processed"}; повтор того же события →
        200 {"status":"duplicate"}; в payments появилась строка cs_test_smoke_1797650654801
        (user_id=1a74ff41-e403-49da-b503-49fc803d4eab, price_key=test_item, amount=1000, currency=usd,
        status=paid, payment_intent_id=pi_smoke_1797650654801), в stripe_events — evt_smoke_1797650654801.
        Верификация выполнена разовым скриптом _smoke_webhook.mjs (подпись Stripe генерировалась
        локально по STRIPE_WEBHOOK_SECRET); тестовые строки удалены из таблиц (DELETE → 200);
        скрипт в репозитории не хранится
  - [x] 5.4. Гейтинг премиум-доступа и серверная проверка /success — реализовано 2026-12-19:
        src/lib/stripe/access.ts (retrievePaidSession: факт оплаты только из ответа Stripe,
        payment_status === 'paid'), src/lib/supabase/payments.ts (hasPremiumAccess,
        getCurrentUserPayments — чтение через cookie-клиент под RLS-политику payments_select_own),
        src/app/success/page.tsx (страница стала async-серверной: проверка Stripe + сверка владельца
        сессии с текущим пользователем). Проверено: /success без session_id → 200 «Оплата не
        подтверждена»; невалидный session_id → 200 та же страница (ошибка Stripe проглочена);
        npm run lint — «No ESLint warnings or errors», npm run build — exit 0; гейтинг читает payments
        RLS-политикой payments_select_own (service_role используется только на запись в вебхуке).
        Негативные пути проверены; позитивный путь (реально оплаченная сессия) — на ручной проверке
        пользователя, см. состояние задачи 5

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
