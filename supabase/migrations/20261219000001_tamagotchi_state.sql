-- Задача 9 (P3): облачное состояние тамагочи (Supabase вместо localStorage).
--
-- Одно состояние на пользователя; весь объект S лежит в jsonb (нормализация не нужна, размер < 2 КБ):
--   hunger/mood/energy/clean, care, born, last, games, fish,
--   achievements[], owned[], worn[], musicMode, roomStyle.
-- sleeping НЕ персистится (сбрасывается на клиенте при загрузке) — см. assets/tamagotchi/tamagotchi.js.
--
-- Читает/пишет сам пользователь из cookie-сессии под RLS (user_id = auth.uid());
-- service_role для этой таблицы в логике НЕ используется.
-- Скрипт идемпотентный: выполняется в Supabase SQL Editor целиком, одной транзакцией.

begin;

-- 1. Таблица состояния ---------------------------------------------------------
create table if not exists public.tamagotchi_state (
  user_id    uuid        primary key references auth.users (id) on delete cascade,
  state      jsonb       not null default '{}'::jsonb,
  version    integer     not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.tamagotchi_state is
  'Облачное состояние тамагочи Барсика: одна строка на пользователя (PK = user_id).';
comment on column public.tamagotchi_state.state is
  'Объект состояния S (статы, care, born, last, games, fish, achievements[], owned[], worn[], musicMode, roomStyle). sleeping не хранится.';
comment on column public.tamagotchi_state.version is
  'Версия схемы состояния — под будущие несовместимые изменения формы S.';

-- updated_at: триггер страхует правки (роут может и сам проставлять значение)
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists tamagotchi_state_set_updated_at on public.tamagotchi_state;
create trigger tamagotchi_state_set_updated_at
  before update on public.tamagotchi_state
  for each row
  execute function public.set_updated_at();

-- 2. Права доступа -------------------------------------------------------------
grant select, insert, update         on public.tamagotchi_state to authenticated;
grant select, insert, update, delete on public.tamagotchi_state to service_role;

-- 3. RLS -----------------------------------------------------------------------
alter table public.tamagotchi_state enable row level security;

drop policy if exists tamagotchi_state_select_own on public.tamagotchi_state;
create policy tamagotchi_state_select_own
  on public.tamagotchi_state
  for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists tamagotchi_state_insert_own on public.tamagotchi_state;
create policy tamagotchi_state_insert_own
  on public.tamagotchi_state
  for insert
  to authenticated
  with check (user_id = auth.uid());

drop policy if exists tamagotchi_state_update_own on public.tamagotchi_state;
create policy tamagotchi_state_update_own
  on public.tamagotchi_state
  for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- PostgREST кеширует схему: без этого уведомления новая таблица может не появиться (PGRST205).
notify pgrst, 'reload schema';

commit;

-- 4. Самопроверка: ОДНА строка (tamagotchi_state).
select table_schema, table_name
from information_schema.tables
where table_name = 'tamagotchi_state'
order by 1, 2;

-- И признак включённого RLS (ожидаем rls_enabled = true).
select relname as table_name, relrowsecurity as rls_enabled
from pg_class
where relnamespace = 'public'::regnamespace
  and relname = 'tamagotchi_state'
order by 1;

-- Политики (ожидаем три строки: select/insert/update).
select policyname, cmd
from pg_policies
where schemaname = 'public' and tablename = 'tamagotchi_state'
order by cmd;
