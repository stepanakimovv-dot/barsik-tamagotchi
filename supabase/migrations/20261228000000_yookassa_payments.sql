-- Миграция платёжного контура на ЮKassa (аддитивная).
-- Старые платежи и stripe_events не меняются: provider у существующих строк = 'stripe'.
-- Новые платежи ЮKassa: payments.id = id платежа ЮKassa, provider = 'yookassa'.
-- payment_events — журнал уведомлений ЮKassa для идемпотентной обработки.

begin;

-- 1. Провайдер платежа ---------------------------------------------------------
alter table public.payments
  add column if not exists provider text not null default 'stripe';

alter table public.payments
  drop constraint if exists payments_provider_check;

alter table public.payments
  add constraint payments_provider_check
  check (provider in ('stripe', 'yookassa'));

comment on table public.payments is
  'Платежи: Stripe (legacy) и ЮKassa (активный контур). PK = id платежа провайдера.';
comment on column public.payments.amount is
  'Сумма в минимальных единицах валюты (копейки для RUB).';
comment on column public.payments.currency is
  'Код валюты в нижнем регистре (rub).';
comment on column public.payments.price_key is
  'Ключ товара из серверного каталога src/lib/payments/prices.ts.';
comment on column public.payments.provider is
  'Платёжный провайдер: stripe (legacy) или yookassa.';

-- 2. Журнал событий ЮKassa ----------------------------------------------------
create table if not exists public.payment_events (
  id         text        primary key,
  provider   text        not null check (provider in ('stripe', 'yookassa')),
  type       text        not null,
  payment_id text,
  payload    jsonb       not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

comment on table public.payment_events is
  'Журнал платёжных уведомлений (ЮKassa). PK = составной ключ события обеспечивает идемпотентность.';
comment on column public.payment_events.payload is
  'Полное тело уведомления — для аудита; статус и сумма всегда перепроверяются через API провайдера.';

create index if not exists payment_events_type_idx       on public.payment_events (type);
create index if not exists payment_events_created_idx    on public.payment_events (created_at desc);
create index if not exists payment_events_payment_id_idx on public.payment_events (payment_id);

-- 3. Права доступа и RLS ------------------------------------------------------
grant select, insert, update, delete on public.payment_events to service_role;

alter table public.payment_events enable row level security;
-- Политик намеренно нет: anon/authenticated журнал не читают, доступ только у service_role.

notify pgrst, 'reload schema';

commit;

-- Самопроверка: колонка provider и таблица payment_events должны существовать.
select table_name, column_name
from information_schema.columns
where table_schema = 'public'
  and (
    (table_name = 'payments' and column_name = 'provider')
    or (table_name = 'payment_events' and column_name = 'provider')
  )
order by table_name;

select relname as table_name, relrowsecurity as rls_enabled
from pg_class
where relnamespace = 'public'::regnamespace
  and relname = 'payment_events';
