-- Подзадача 5.1: таблицы платёжного контура (Stripe Checkout + Webhook).
-- Соответствует коду src/lib/stripe/webhook.ts:
--   stripe_events: id = event.id (PK => повторная вставка даёт 23505 => статус 'duplicate'),
--                  type = event.type, payload = всё событие Stripe.
--   payments:      id = Checkout Session id (для неудачной оплаты — id PaymentIntent),
--                  запись через upsert по id, источник — только сервер с ключом service_role.
-- Скрипт идемпотентный: запускается в Supabase SQL Editor целиком, одной транзакцией.

begin;

-- 1. Журнал входящих событий Stripe ------------------------------------------
create table if not exists public.stripe_events (
  id         text        primary key,
  type       text        not null,
  payload    jsonb       not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

comment on table public.stripe_events is
  'Журнал входящих событий Stripe. PK = event.id обеспечивает идемпотентность обработки.';
comment on column public.stripe_events.payload is
  'Полное событие Stripe (Event) — для аудита и повторной обработки.';

create index if not exists stripe_events_type_idx    on public.stripe_events (type);
create index if not exists stripe_events_created_idx on public.stripe_events (created_at desc);

-- 2. Платежи ------------------------------------------------------------------
create table if not exists public.payments (
  id                text        primary key,
  user_id           uuid        references auth.users (id) on delete set null,
  price_key         text,
  amount            integer,
  currency          text,
  status            text        not null,
  payment_intent_id text,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  constraint payments_status_check check (status in ('paid', 'failed'))
);

comment on table public.payments is
  'Платежи по Checkout Session. PK = session.id; запись выполняется только через service_role (вебхук).';
comment on column public.payments.amount is
  'Сумма в минимальных единицах валюты (например, центы) — session.amount_total.';
comment on column public.payments.price_key is
  'Ключ товара из серверного каталога src/lib/stripe/prices.ts.';

create index if not exists payments_user_id_idx        on public.payments (user_id);
create index if not exists payments_status_idx         on public.payments (status);
create index if not exists payments_created_at_idx     on public.payments (created_at desc);
create index if not exists payments_payment_intent_idx on public.payments (payment_intent_id);

-- updated_at: вебхук проставляет значение сам, триггер страхует остальные правки
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists payments_set_updated_at on public.payments;
create trigger payments_set_updated_at
  before update on public.payments
  for each row
  execute function public.set_updated_at();

-- 3. Права доступа --------------------------------------------------------------
-- Роли anon/authenticated/service_role в Supabase существуют всегда.
-- service_role обходит RLS, но права на сами таблицы ему всё равно нужны.
grant select, insert, update, delete on public.stripe_events to service_role;
grant select, insert, update, delete on public.payments      to service_role;
grant select                        on public.payments       to authenticated;

-- 4. RLS -----------------------------------------------------------------------
alter table public.stripe_events enable row level security;
alter table public.payments      enable row level security;

-- stripe_events: политик намеренно нет => доступ только у service_role (обходит RLS).
-- anon/authenticated журнал событий не читают.
-- payments: пользователь видит только свои платежи; вставка/правка — только service_role.
drop policy if exists payments_select_own on public.payments;
create policy payments_select_own
  on public.payments
  for select
  to authenticated
  using (user_id = auth.uid());

-- PostgREST кеширует схему: без этого уведомления новые таблицы могут не появиться в REST API
-- (ошибка PGRST205 «Could not find the table in the schema cache»).
notify pgrst, 'reload schema';

commit;

-- 5. Самопроверка: в панели результатов должны появиться ДВЕ строки (payments, stripe_events).
select table_schema, table_name
from information_schema.tables
where table_name in ('payments', 'stripe_events')
order by 1, 2;

-- И признак включённого RLS (ожидаем rls_enabled = true у обеих таблиц).
select relname as table_name, relrowsecurity as rls_enabled
from pg_class
where relnamespace = 'public'::regnamespace
  and relname in ('payments', 'stripe_events')
order by 1;
