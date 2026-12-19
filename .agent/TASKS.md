# Бэклог
- (открытых задач нет — задачи 6 (P2.1), 7 (P2.2), 8 (P3), 9 (P3) заведены и закрыты)
- P3 (требует согласования): реальный режим оплаты — prod-ключи, prod-webhook, подписки/срок
  действия премиума
- (защита статических ассетов тамагочи вынесена в задачу 8 (P3) и закрыта 2026-12-19)
- (облачное сохранение состояния тамагочи вынесено в задачу 9 (P3) и закрыто 2026-12-19)
- P3: гигиена репозитория — удаление дублей (cats.html, cats1_old.html, index.html, tamagotchi.html),
  снятие legacy-исключений .eslintignore, обновление README, CI (lint+build)
- P3 (выполнять при первом деплое): при выкладке на Vercel/serverless добавить
  outputFileTracingIncludes для assets/tamagotchi/* в next.config.mjs — иначе Route Handler не увидит
  файлы (fs от process.cwd() вне бандла). Решение: включить трассировку этих файлов в конфиг перед
  первым деплоем

# В работе
- (пусто — задача 9 (P3) закрыта 2026-12-19; задач в работе нет)

# Готово
- [x] 9. P3 — Облачное сохранение состояния тамагочи (Supabase) вместо localStorage — старт
      2026-12-19, приоритет P3. План утверждён 2026-12-19 (порядок: SQL-миграция → API-роут → патч
      tamagotchi.js). Кратко:
      - таблица public.tamagotchi_state (user_id uuid PK → auth.users on delete cascade, state jsonb,
        version int, created_at/updated_at) + RLS select/insert/update для authenticated при
        user_id = auth.uid(); service_role не используется — читает/пишет сам пользователь из cookie-сессии
      - API src/app/api/tamagotchi/state/route.ts (GET/PUT, runtime nodejs, cookie-сессия); middleware уже
        требует сессию на /api/*
      - серверная валидация PUT: белый список ключей/типов (числа, булевы, строки, массивы строк),
        лишние ключи отбрасываются, лимит размера 16 КБ
      - одноразовая миграция localStorage barsik_tamagotchi_v1:<userId> → облако при первом входе (если
        на сервере пусто); далее облако — source of truth, localStorage — кэш/офлайн-буфер
      - частота записи в облако: debounce по значимым действиям + периодический снапшот + flush на
        pagehide/visibilitychange; dirty-флаг, запись только при изменениях
      - оффлайн: играем из кэша, ненавязчивый индикатор, копим последний снапшот, дозаливаем при
        'online'/следующем действии (last-write-wins)
      DoD: при первом входе состояние переносится в облако; далее облако — источник истины; при оффлайне
      игра не ломается и данные не теряются; лишних записей в БД нет; lint/build чисто.
      Сделано: SQL-миграция supabase/migrations/20261219000001_tamagotchi_state.sql применена в проекте
      Supabase; API src/app/api/tamagotchi/state/route.ts (GET/PUT, cookie-сессия, серверная валидация
      ключей/типов, лимит 16 КБ); патч assets/tamagotchi/tamagotchi.js (cache-first + облако как source of
      truth, разовая миграция localStorage v1 → облако, debounce/снапшот/flush, оффлайн-очередь, LWW).
      Фиксы: (1) облако применяется без сравнения last при отсутствии локального снапшота (hadLocalState);
      (2) flush до ответа cloudLoad буферизуется (cloud.ready/pending) + нет эхо-записи (cloud.lastSent)
      Проверено 2026-12-19: lint чисто; build exit 0; облачные E2E (авто): валидация PUT (лишние ключи
      отброшены, worn/care/owned/achievements сохранены, 400/401/413), RLS-изоляция (чужое не читается,
      вставка за другого → 403), round-trip GET/PUT ALL OK; репро гонки: старое поведение затирало облако
      дефолтом, новое — APPLY целиком без перезаписи. Браузерные сценарии (пользователь): 1) перенос
      v1→облако — один PUT 200, строка обновилась; 2) оффлайн→вход — в Offline PUT падал (тост), после
      возврата сети и перезагрузки прогресс сохранён, дозаливка 200, care не обнулился; 3) простой 1 мин —
      лишних PUT нет (≤1 снапшот/мин); доп. чистое приватное окно — Барсик с короной, care=71, без
      сброса/перезаписи. Коммит — P3 (задача 9): облачное состояние тамагочи (Supabase) вместо localStorage

- [x] 8. P3 — Защита статических ассетов тамагочи (three.min.js, cat3d.js, music.js,
      tamagotchi.js) через Route Handler с проверкой hasPremiumAccess() — старт 2026-12-19, приоритет P3
      Цель: закрыть прямой доступ по URL к 3D-скриптам тамагочи; сейчас файлы в public/ отдаются
      публично, гейтинг 3.4 защищает только страницу и инициализацию сцены. Ассеты должны отдаваться
      лишь с премиум-сессией; URL загрузки не меняем, цепочка three → cat3d → music → tamagotchi
      сохраняется.
      Решения (утверждены пользователем 2026-12-19):
      - отдача через Route Handler с проверкой hasPremiumAccess(); подписанные URL НЕ используем
      - URL скриптов прежние (/lib/three.min.js, /js/cat3d.js, /js/music.js, /js/tamagotchi.js) —
        перехват через rewrites().beforeFiles в next.config.mjs на /api/assets/...
      - ассеты переносятся из public/ в приватный каталог assets/tamagotchi/ (вне линтуемых каталогов,
        статически не отдаётся)
      - Cache-Control: в prod 'private, max-age=31536000, immutable'; в dev (NODE_ENV !== 'production')
        'no-store' — чтобы правки ассетов не залипали в браузерном кэше; private обязателен, т.к.
        контент авторизационный
      - barbie_meow.mid остаётся публичным (медиа, не логика)
      - в ответ 200 добавляем Content-Length (размер буфера) и X-Content-Type-Options: nosniff
      - белый список файлов в хендлере: всё, чего нет в списке, → 404; ошибка чтения payments → deny
      Шаги:
      8.1 git mv public/lib/three.min.js и public/js/*.js → assets/tamagotchi/; удалить пустые
          public/js, public/lib (barbie_meow.mid не трогаем)
      8.2 rewrites().beforeFiles в next.config.mjs: 4 явных правила URL → /api/assets/...
      8.3 src/app/api/assets/[...path]/route.ts (runtime nodejs, dynamic): allowlist (path →
          file+contentType), hasPremiumAccess() gate (иначе 403), readFile из assets/tamagotchi,
          200 с Content-Type/Cache-Control/Content-Length/nosniff
      DoD: /js/*.js и /lib/three.min.js без премиум-сессии → 403 (в т.ч. прямой /api/assets/...);
      с премиум-сессией → 200 и корректные заголовки Content-Type/Content-Length/Cache-Control;
      /barbie_meow.mid → 200; цепочка загрузки three → cat3d → music → tamagotchi работает без
      регрессий; lint/build чисто; TASKS.md и REPORT.md обновлены.
      Сделано: public/lib/three.min.js и public/js/{cat3d,music,tamagotchi}.js перенесены (git mv) в
      assets/tamagotchi/ (приватный каталог — статически не отдаётся, вне линтуемых каталогов), пустые
      public/js и public/lib удалены, public/barbie_meow.mid не тронут; next.config.mjs —
      rewrites().beforeFiles (4 явных правила /lib/three.min.js и /js/{cat3d,music,tamagotchi}.js →
      /api/assets/...); новый src/app/api/assets/[...path]/route.ts (runtime='nodejs',
      dynamic='force-dynamic') — белый список путь→{file, contentType}, гейт hasPremiumAccess()
      (cookie-сессия под RLS, ошибка чтения → deny), readFile из assets/tamagotchi, 200 с
      Content-Type/Content-Length/Cache-Control/X-Content-Type-Options: nosniff, неизвестный ключ → 404,
      нет премиума → 403. Тело ответа обёрнуто в Uint8Array (Buffer не принимается как BodyInit)
      Проверено 2026-12-19: lint — «No ESLint warnings or errors» (exit 0); build — exit 0, маршрут
      /api/assets/[...path] — ƒ Dynamic, /tamagotchi 2.21 kB (Three.js не в бандле); без сессии
      /js/{cat3d,music,tamagotchi}.js и /lib/three.min.js → 403, /barbie_meow.mid → 200; прямой обход
      /api/assets/js/cat3d.js и /api/assets/lib/three.min.js → 403, /api/assets/js/nope.js → 404;
      регрессии — /, /gallery, /tamagotchi → 307 /login, /login, /register → 200; в логе dev ошибок нет;
      проверено пользователем: под премиум-сессией все 4 ассета → 200, Content-Type и Content-Length
      корректные, Cache-Control в dev = no-store, сцена Барсика работает как раньше, в инкогнито
      /js/cat3d.js → 403. Коммит — P2.2 (P3/задача 8): гейтинг статических ассетов тамагочи через
      Route Handler (rewrite beforeFiles, белый список, fail-safe deny, dev no-store / prod private
      immutable)

- [x] 7. P2.2 — Перенос продукта (галерея + 3D-тамагочи) в App Router — старт 2026-12-19, приоритет P2 —
      ЗАКРЫТА 2026-12-19: продукт перенесён в App Router, премиум-гейтинг на сервере; подзадачи 3.1–3.5
      закрыты, DoD выполнен
      Архитектурные решения (утверждены пользователем 2026-12-19): Three.js — вариант А (глобальный
      lib/three.min.js r128 через next/script strategy="afterInteractive", версию не меняем);
      localStorage — неймспейс по userId (barsik_tamagotchi_v1:<userId>) + миграция: если нового ключа
      нет, читаем старый (только на клиенте); облачное сохранение — отдельная будущая задача;
      микрофон/AudioContext — строго в useEffect по действию пользователя с полным cleanup.
      Переносим существующую vanilla-логику без переписывания (оборачиваем), каждый шаг = коммит +
      ручная проверка.
      - [x] 3.1 Каркас маршрутов и ассеты — /src/app/gallery, /src/app/tamagotchi (тонкие Server
            Component-обёртки), статика в /public (js/, lib/three.min.js, barbie_meow.mid), ссылки в
            шапке; цель: маршруты отдаются (200 под сессией)
            Сделано: маршруты src/app/gallery/page.tsx и src/app/tamagotchi/page.tsx (Server
            Components с metadata, плейсхолдер до 3.2/3.3); статика скопирована в public/ —
            public/js/{cat3d,music,tamagotchi}.js, public/lib/three.min.js, public/barbie_meow.mid
            (loadMidi('barbie_meow.mid') резолвится от корня); в site-header.tsx добавлена навигация
            «Галерея»/«Тамагочи». Исправлен баг matcher в src/middleware.ts: расширения .js/.mid не
            исключались и статика уходила на /login — matcher обобщён до исключения любых файлов с
            расширением (.*\\.[^/]*$)
            Проверено 2026-12-19 (dev, без сессии): GET /gallery → 307 /login; GET /tamagotchi → 307
            /login (маршруты есть, защищены middleware); /js/*.js, /lib/three.min.js,
            /barbie_meow.mid → 200; POST /api/stripe/checkout → 401. npm run lint — чисто; npm run
            build — exit 0, в выводе /gallery и /tamagotchi (First Load JS 87.5 kB, Three.js не в
            бандле — на главную не попадает)
      - [x] 3.2 Эмо-котик (index.html) — src/components/emo-cat/EmoCat.tsx ('use client');
            inline-скрипт (≈338–574) → useEffect; микрофон/AudioContext только на клиенте и по
            действию, cleanup (stopMic, ctx.close, снятие beforeunload); DOM-id через ref на корень
            Сделано: index.html перенесён в компонент EmoCat.tsx — вся разметка (эмо-котик, галерея
            из 4 котов, meow-строка, темы) + JSDoc; логика из inline-скрипта инкапсулирована в
            useEffect и работает через root.querySelector (getElementById → root-scoped $, rootEl —
            non-null алиас для замыканий); inline onclick заменены на addEventListener в effect
            (data-emotion/data-theme для demo-кнопок и тем). Ключи: getUserMedia/AudioContext
            создаются только по клику в toggleMic/ensureCtx; cleanup — stopMic (stop tracks, cancel
            RAF), ctx.close(), снятие beforeunload и всех слушателей. Стили вынесены в
            src/components/emo-cat/emo-cat.css, все селекторы ограничены .emo-cat-root (body/*-reset
            из index.html не трогают приложение); keyframes и .luna-eye перенесены из inline <style>
            в SVG. Страница src/app/gallery/page.tsx теперь рендерит <EmoCat />
            Проверено 2026-12-19: npm run lint — «No ESLint warnings or errors»; npm run build —
            exit 0, /gallery = 6.12 kB (First Load 102 kB), SSR/hydration статичной разметки;
            GET /gallery без сессии → 307 /login. Типизация: Float32Array<ArrayBuffer>/
            Uint8Array<ArrayBuffer> (TS 5.7 generic) для AnalyserNode; rootEl из-за possibly-null в
            замыканиях
      - [x] 3.3 3D-тамагочи — src/components/tamagotchi/Tamagotchi.tsx ('use client') + динамический
            импорт с ssr:false; next/script (afterInteractive) в порядке three → cat3d → music →
            tamagotchi только на /tamagotchi; контейнер #scene через ref, init3D в useEffect, cleanup
            (стоп RAF, renderer.dispose, снять resize, удалить canvas); localStorage
            barsik_tamagotchi_v1:<userId> + миграция старого ключа
            Сделано: разметка tamagotchi.html перенесена в Tamagotchi.tsx (все id сохранены — скрипт
            ищет по id; inline onclick → React-обработчики через call(name,...) → window-функции).
            Скрипты грузятся цепочкой next/script (afterInteractive) с onLoad: three → cat3d → music →
            tamagotchi (порядок гарантирован; гипотетический параллельный afterInteractive мог бы
            рассинхронизировать глобальные const T/S). Стили — src/components/tamagotchi/tamagotchi.css,
            все селекторы под .tamagotchi-root (глобальные html/body/* заменены; корень fixed inset:0),
            чтобы CSS не влиял на другие страницы. SSR отключён: страница серверная читает userId
            (getAuthenticatedUserId) и рендерит <TamagotchiLoader>, который через next/dynamic(ssr:false)
            монтирует сцену только в браузере. localStorage: public/js/tamagotchi.js пропатчен —
            BASE_KEY + неймспейс по data-user-id на #scene (KEY = barsik_tamagotchi_v1:<userId>), в load()
            миграция: если нового ключа нет — читаем старый общий. Скрипты самобутстрапятся (init3D($('scene'))
            на загрузке), поэтому ручной init не нужен; при размонтировании вызывается window.stopMic().
            Навигация на /tamagotchi — полной загрузкой (<a>, без client-роутинга), т.к. глобальные
            скрипты инициализируются один раз на документ
            Проверено 2026-12-19: node --check public/js/*.js — syntax OK; npm run lint — чисто;
            npm run build — exit 0, /tamagotchi = 1.32 kB (First Load 89.1 kB), Three.js НЕ в бандле
            (грузится скриптом из /lib/three.min.js); dev: GET /tamagotchi без сессии → 307 /login;
            /js/*.js, /lib/three.min.js, /barbie_meow.mid → 200. Известное ограничение: тамагочи —
            полноэкранная сцена (fixed inset:0), из-за навигации полной загрузкой; 3D-рендер и
            персонаж требуют ручной проверки в браузере
      - [x] 3.4 Гейтинг премиума — на сервере /tamagotchi (или премиум-раздела) через
            hasPremiumAccess(); без оплаты — заглушка + CTA на оплату
            Сделано: src/app/tamagotchi/page.tsx — Promise.all([getAuthenticatedUserId(),
            hasPremiumAccess()]); при !premium рендерится PremiumPaywall, иначе TamagotchiLoader.
            Новый src/components/tamagotchi/PremiumPaywall.tsx ('use client') — заглушка со встроенной
            кнопкой оплаты (POST /api/stripe/checkout, priceKey 'test_item' — тем же кодом, что на
            главной)
            Решения (утверждены пользователем 2026-12-19):
            - проверка строго в серверном src/app/tamagotchi/page.tsx до рендера:
              Promise.all([getAuthenticatedUserId(), hasPremiumAccess()])
            - при отказе — ЗАГЛУШКА (HTTP 200), НЕ redirect и НЕ 403 (обоснование: 200 для HTML-страницы,
              нет потери контекста и петли редиректов)
            - CTA — встроенная кнопка оплаты (POST /api/stripe/checkout тем же кодом, что на главной),
              без перехода на главную
            - при отказе в HTML-ответе НЕ должно быть ни разметки сцены (#scene и т.д.), ни
              <Script src="/lib/three.min.js|/js/cat3d.js|/js/music.js|/js/tamagotchi.js">
            - клиентской проверки как средства доступа нет; любая клиентская подсказка — только UX
            - fail-safe: ошибка чтения payments → deny + console.error (уже в hasPremiumAccess)
            - идентичность — из cookie-сессии (RLS payments_select_own, user_id = auth.uid()), не из
              аргументов клиента; service_role для чтения не используется
            - защита самих ассетов (Route Handler/подписанные URL) — вынесена в P3, в 3.4 не входит
            Проверено 2026-12-19 (детерминированно): временно открыв /tamagotchi без сессии (нет сессии →
            нет премиума → deny), получили HTTP 200 с заглушкой (кнопка оплаты есть), при этом в HTML
            ОТСУТСТВУЮТ id="scene", id="topbar", /lib/three.min.js, /js/cat3d.js, /js/music.js,
            /js/tamagotchi.js — сцена и 3D-скрипты клиенту не отправляются. Правка middleware откатана:
            GET /tamagotchi снова 307 /login (git diff — только page.tsx). lint — чисто; build — exit 0
            (/tamagotchi 2.21 kB)
            DoD: без премиума — заглушка и отсутствие Script/#scene в HTML ответа; с премиумом — полная
            сцена; lint/build чисто — ВЫПОЛНЕНО
      - [x] 3.5 Уборка и README — удалить index.html, cats.html, cats1_old.html, tamagotchi.html,
            js/, lib/ после проверки переноса; снять legacy-исключения .eslintignore; обновить README
            Сделано: удалены корневые index.html, cats.html, cats1_old.html, tamagotchi.html и каталоги
            js/, lib/ (vanilla-версия; рабочие копии живут в public/). .eslintignore сокращён до
            node_modules/ и .next/ (снято легаси-исключение js//lib//*.html). README переписан под
            Next.js-приложение: возможности, стек, переменные окружения, таблица маршрутов, миграция БД,
            структура, примечания
            Проверено 2026-12-19: предварительно убедились, что ссылок на корневые html/js/lib нет ни в
            src/, ни в public/; npm run lint — чисто; npm run build — exit 0 (/gallery 6.08 kB,
            /tamagotchi 2.21 kB); dev: /, /gallery, /tamagotchi → 307 /login; /login, /register → 200;
            /js/*.js, /lib/three.min.js, /barbie_meow.mid → 200 (публичные копии на месте);
            /index.html, /tamagotchi.html → 404 (удалены)
      DoD: /gallery и /tamagotchi доступны под сессией; эмо-котик и 3D-тамагочи работают без регрессий
      (сцена, микрофон, музыка, сохранение с неймспейсом userId); Three.js не попадает на главную;
      премиум-гейтинг на сервере; lint/build чисто; TASKS.md и REPORT.md обновлены.

- [x] 6. P2.1 — Полнота Auth (регистрация, подтверждение email, выход, защита маршрутов) — старт
      2026-12-19, приоритет P2 — ЗАКРЫТА 2026-12-19: e2e регистрации/авторизации пройден пользователем
      Итог: вход только email/пароль (OAuth не подключён — по решению пользователя позже);
      email-подтверждение включено; регистрация открытая. Новые файлы: src/app/register/page.tsx
      (2.1.1 — signUp с emailRedirectTo=<origin>/api/auth/callback, экран «Подтвердите email»),
      src/app/api/auth/callback/route.ts (2.1.2 — GET ?code= → exchangeCodeForSession → /, иначе
      /login?error=confirm), src/components/logout-button.tsx (2.1.3 — signOut), 
      src/middleware.ts + src/lib/supabase/middleware.ts (2.1.4 — getMiddlewareAuth),
      src/components/site-header.tsx (2.1.5 — email + «Выйти»/«Войти»). Изменены: layout.tsx (шапка),
      lib/supabase/server.ts (getAuthenticatedUserEmail), login/page.tsx (ссылка на /register),
      page/login/register/success/cancel (min-h-screen → flex-1 под шапку)
      Проверено пользователем end-to-end 2026-12-19 (новый пользователь, полный цикл): регистрация →
      подтверждение email → вход; в шапке отображаются email и кнопка «Выйти»; «Выйти» выполняет
      редирект на /login; middleware защищает маршруты — / без сессии редиректит на /login; оплата
      новым пользователем прошла успешно — редирект на /success, вебхук зафиксировал
      checkout.session.completed, в payments строка со status='paid'. Авто: lint — «No ESLint
      warnings or errors»; build — exit 0,
      ƒ Middleware (89.3 kB); GET / без сессии → 307 /login; /api/auth/callback без code → 307
      /login?error=confirm; POST /api/stripe/checkout → 401; POST /api/stripe/webhook → 400
      Особенности: middleware.ts обязателен в src/ (при наличии src/ Next игнорирует файл в корне);
      getAuthenticatedUserId в middleware недоступен (нет cookies() из next/headers) — введён
      getMiddlewareAuth с cookie-адаптером запрос→ответ; для /api/* при отсутствии сессии — 401, а не
      редирект (сохранение контракта checkout 401)
      DoD: регистрация → подтверждение email → вход → выход; неавторизованный доступ к защищённым
      маршрутам редиректит на /login; npm run build без ошибок. — ВЫПОЛНЕНО
- [x] 5. Данные: сохранение платежей и премиум-доступ (Supabase) — старт 2026-12-19, приоритет P1 —
      ЗАКРЫТА 2026-12-19: позитивный путь пройден пользователем end-to-end, платёжный контур замкнут
      Итог: SQL-миграция supabase/migrations/20261219000000_init_payments.sql применена в проекте
      ztqcyhygormjxcilextw (public.payments и public.stripe_events, RLS включён, самопроверка 2 + 2);
      SUPABASE_SERVICE_ROLE_KEY (sb_secret_…, без NEXT_PUBLIC_) в .env.local; вебхук идемпотентно
      пишет событие в stripe_events и платёж в payments со status='paid' (processed → duplicate →
      строка в payments); гейтинг премиума и серверная проверка /success — src/lib/stripe/access.ts,
      src/lib/supabase/payments.ts (чтение payments под RLS payments_select_own),
      src/app/success/page.tsx (async-серверная: session_id проверяется через Stripe и сверяется с
      владельцем сессии). Коммит fe183b8 (+299/−11, 6 файлов)
      Проверено пользователем end-to-end 2026-12-19: вход под test@catprogram.city → «Оплатить» →
      карта 4242 4242 4242 4242 → форма Stripe (email, имя, страна) → редирект на /success, где
      отображаются товар, сумма и «Премиум-доступ активирован»; в терминале stripe listen
      зафиксировано checkout.session.completed; в public.payments строка со status='paid' и
      корректным user_id
      DoD: вебхук пишет платёж (paid/failed), повтор идемпотентен; /success подтверждает оплату
      серверно (не по URL); премиум-доступ выдаётся только оплатившим; lint/build чисто. — ВЫПОЛНЕНО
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
