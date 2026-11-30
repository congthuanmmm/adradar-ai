-- ViralOwl core schema
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  email text,
  created_at timestamptz not null default now(),
  plan text not null default 'trial',
  search_credits int not null default 5,
  teardown_credits int not null default 3,
  searches_total int not null default 0,
  teardowns_total int not null default 0
);

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email) values (new.id, new.email) on conflict do nothing;
  return new;
end; $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Normalized ads / videos shared by all users
create table if not exists public.items (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('ad', 'video')),
  platform text not null,
  external_id text not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  unique (platform, external_id)
);

create table if not exists public.search_cache (
  key text primary key,
  platform text not null,
  query text not null,
  country text not null,
  item_ids uuid[] not null default '{}',
  meta jsonb not null default '{}',
  cost_usd numeric(10,5) not null default 0,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);

create table if not exists public.searches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users on delete set null,
  query text not null,
  country text not null,
  keywords text[] not null default '{}',
  cached boolean not null default false,
  cost_usd numeric(10,5) not null default 0,
  sources jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index if not exists searches_user_idx on public.searches (user_id, created_at desc);

create table if not exists public.api_spend (
  day date not null,
  provider text not null,
  usd numeric(10,5) not null default 0,
  units int not null default 0,
  calls int not null default 0,
  primary key (day, provider)
);

create table if not exists public.app_state (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.teardowns (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  item_id uuid not null references public.items on delete cascade,
  result jsonb not null,
  cost_usd numeric(10,5) not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists teardowns_user_idx on public.teardowns (user_id, created_at desc);

create table if not exists public.briefs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  teardown_id uuid not null references public.teardowns on delete cascade,
  product jsonb not null,
  result jsonb not null,
  created_at timestamptz not null default now()
);

create table if not exists public.boards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  name text not null,
  share_slug text unique,
  created_at timestamptz not null default now()
);

create table if not exists public.board_items (
  board_id uuid not null references public.boards on delete cascade,
  item_id uuid not null references public.items on delete cascade,
  tags text[] not null default '{}',
  note text,
  media_key text,
  thumb_key text,
  created_at timestamptz not null default now(),
  primary key (board_id, item_id)
);

-- RLS: everything goes through server routes with the service role,
-- clients may only read their own rows.
alter table public.profiles enable row level security;
alter table public.items enable row level security;
alter table public.search_cache enable row level security;
alter table public.searches enable row level security;
alter table public.api_spend enable row level security;
alter table public.app_state enable row level security;
alter table public.teardowns enable row level security;
alter table public.briefs enable row level security;
alter table public.boards enable row level security;
alter table public.board_items enable row level security;

drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles for select using (auth.uid() = id);
drop policy if exists "own searches" on public.searches;
create policy "own searches" on public.searches for select using (auth.uid() = user_id);
drop policy if exists "own teardowns" on public.teardowns;
create policy "own teardowns" on public.teardowns for select using (auth.uid() = user_id);
drop policy if exists "own briefs" on public.briefs;
create policy "own briefs" on public.briefs for select using (auth.uid() = user_id);
drop policy if exists "own boards" on public.boards;
create policy "own boards" on public.boards for select using (auth.uid() = user_id);

-- Atomic credit consumption: returns remaining credits or null if none left.
create or replace function public.consume_credit(p_user uuid, p_kind text)
returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if p_kind = 'search' then
    update profiles set search_credits = search_credits - 1, searches_total = searches_total + 1
      where id = p_user and search_credits > 0 returning search_credits into n;
  elsif p_kind = 'teardown' then
    update profiles set teardown_credits = teardown_credits - 1, teardowns_total = teardowns_total + 1
      where id = p_user and teardown_credits > 0 returning teardown_credits into n;
  end if;
  return n;
end; $$;

create or replace function public.refund_credit(p_user uuid, p_kind text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_kind = 'search' then
    update profiles set search_credits = search_credits + 1, searches_total = greatest(searches_total - 1, 0) where id = p_user;
  elsif p_kind = 'teardown' then
    update profiles set teardown_credits = teardown_credits + 1, teardowns_total = greatest(teardowns_total - 1, 0) where id = p_user;
  end if;
end; $$;

create or replace function public.add_spend(p_provider text, p_usd numeric, p_units int)
returns numeric language plpgsql security definer set search_path = public as $$
declare total numeric;
begin
  insert into api_spend (day, provider, usd, units, calls)
  values ((now() at time zone 'utc')::date, p_provider, p_usd, p_units, 1)
  on conflict (day, provider) do update
    set usd = api_spend.usd + excluded.usd, units = api_spend.units + excluded.units, calls = api_spend.calls + 1;
  select coalesce(sum(usd), 0) into total from api_spend where day = (now() at time zone 'utc')::date;
  return total;
end; $$;

revoke execute on function public.consume_credit(uuid, text) from public, anon, authenticated;
revoke execute on function public.refund_credit(uuid, text) from public, anon, authenticated;
revoke execute on function public.add_spend(text, numeric, int) from public, anon, authenticated;
grant execute on function public.consume_credit(uuid, text) to service_role;
grant execute on function public.refund_credit(uuid, text) to service_role;
grant execute on function public.add_spend(text, numeric, int) to service_role;
