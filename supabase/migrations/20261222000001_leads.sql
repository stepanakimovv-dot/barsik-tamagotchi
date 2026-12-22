-- Шаг 1: лиды для воронки курсов (лид-магнит /free).
-- Таблица доступна только service_role (admin client в /api/leads):
--   * RLS включён;
--   * политик для anon/authenticated нет;
--   * гранты у anon/authenticated явно отозваны.
-- Скрипт идемпотентный: выполняется в Supabase SQL Editor целиком, одной транзакцией.

begin;

-- 1. Таблица лидов -----------------------------------------------------------
create table if not exists public.leads (
  id           uuid        primary key default gen_random_uuid(),
  email        text        not null unique,
  name         text,
  source       text,
  utm_source   text,
  utm_medium   text,
  utm_campaign text,
  consent_at   timestamptz not null,
  status       text        not null default 'new',
  created_at   timestamptz not null default now()
);

comment on table public.leads is
  'Лиды из форм воронки (например, лид-магнит /free). Запись — только через service_role.';
comment on column public.leads.email is
  'Нормализованный email (trim + lowercase на стороне API); уникальный ключ для ON CONFLICT DO NOTHING.';
comment on column public.leads.consent_at is
  'Момент согласия на обработку персональных данных (ставится сервером).';
comment on column public.leads.status is
  'Статус лида в воронке: new / nurturing / offer / customer / unsubscribed.';

create index if not exists leads_created_at_idx on public.leads (created_at desc);
create index if not exists leads_status_idx     on public.leads (status);

-- 2. Права доступа -----------------------------------------------------------
-- В Supabase новые таблицы в public по умолчанию могут получать гранты для
-- anon/authenticated, поэтому явно отзываем всё и выдаём доступ только service_role.
revoke all on table public.leads from public, anon, authenticated;
grant select, insert, update, delete on table public.leads to service_role;

-- 3. RLS ---------------------------------------------------------------------
-- Политик намеренно нет: anon/authenticated не читают и не пишут.
-- service_role обходит RLS, но гранты на таблицу ему всё равно нужны (выше).
alter table public.leads enable row level security;

-- PostgREST кеширует схему: без этого уведомления новая таблица может не появиться в REST API.
notify pgrst, 'reload schema';

commit;

-- 4. Самопроверка ------------------------------------------------------------
-- Ожидаем одну строку: leads, rls_enabled = true.
select relname as table_name, relrowsecurity as rls_enabled
from pg_class
where relnamespace = 'public'::regnamespace
  and relname = 'leads';

-- Ожидаем только service_role (грантов у anon/authenticated быть не должно).
select grantee, privilege_type
from information_schema.role_table_grants
where table_schema = 'public'
  and table_name = 'leads'
order by grantee, privilege_type;
