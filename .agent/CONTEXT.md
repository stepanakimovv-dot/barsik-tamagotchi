# Стек
- Next.js 14 (App Router)
- TypeScript
- Tailwind CSS
- Supabase (Auth + Database)
- @supabase/ssr — cookie-сессии Supabase на сервере

# Архитектура
- /src/app — роутинг
- /src/app/login — страница входа
- /src/app/api — серверные роуты
- /src/app/api/auth/callback — обработка OAuth
- /src/components — UI
- /src/lib — логика и API
- /src/lib/supabase — клиент Supabase
- /src/styles — темы

# Глоссарий
[Термины, аббревиатуры, внутренние названия]

# Запреты
[Что нельзя трогать, какие файлы locked]
