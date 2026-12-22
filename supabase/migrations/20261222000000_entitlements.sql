-- Шаг 2: entitlements — права доступа, выдаваемые по оплаченным товарам.
-- Источник для Stripe — public.payments (id = Checkout Session id).
-- Backfill: только оплаченные cat_premium_month; test_item доступ не даёт.
-- Срок для cat_premium_month — 30 дней (синхронизировано с PRICES.cat_premium_month.accessDays).

begin;

create table if not exists public.entitlements (
  id                uuid        primary key default gen_random_uuid(),
  user_id           uuid        not null references auth.users (id) on delete cascade,
  product_key       text        not null,
  status            text        not null default 'active',
  access_until      timestamptz,
  source_payment_id text        not null references public.payments (id) on delete cascade,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  constraint entitlements_status_check check (status in ('active', 'revoked', 'expired')),
  constraint entitlements_source_product_unique unique (source_payment_id, product_key)
);

comment on table public.entitlements is
  'Права доступа пользователя. Одна оплата может выдать одно или несколько прав (product_key).';
comment on column public.entitlements.product_key is
  'Ключ товара/права: для Stripe совпадает с price_key (например, cat_premium_month).';
comment on column public.entitlements.access_until is
  'До какого момента действует доступ; null означает бессрочный доступ.';
comment on column public.entitlements.source_payment_id is
  'Платёж-источник (public.payments.id = Stripe Checkout Session id).';

create index if not exists entitlements_user_product_idx
  on public.entitlements (user_id, product_key, status);
create index if not exists entitlements_access_until_idx
  on public.entitlements (access_until);

-- updated_at: триггер из init_payments.sql страхует изменения статуса/срока.
drop trigger if exists entitlements_set_updated_at on public.entitlements;
create trigger entitlements_set_updated_at
  before update on public.entitlements
  for each row
  execute function public.set_updated_at();

-- Права доступа: пользователь только читает свои записи под RLS,
-- запись/изменение — только service_role (webhook/админские операции).
grant select on public.entitlements to authenticated;
grant select, insert, update, delete on public.entitlements to service_role;

alter table public.entitlements enable row level security;

drop policy if exists entitlements_select_own on public.entitlements;
create policy entitlements_select_own
  on public.entitlements
  for select
  to authenticated
  using (user_id = auth.uid());

-- Backfill старых оплат: только cat_premium_month, срок от payments.created_at.
-- Повторный запуск безопасен благодаря unique (source_payment_id, product_key).
insert into public.entitlements (user_id, product_key, status, access_until, source_payment_id)
select
  p.user_id,
  p.price_key,
  'active',
  p.created_at + interval '30 days',
  p.id
from public.payments p
where p.status = 'paid'
  and p.price_key = 'cat_premium_month'
  and p.user_id is not null
on conflict (source_payment_id, product_key) do nothing;

notify pgrst, 'reload schema';

commit;
