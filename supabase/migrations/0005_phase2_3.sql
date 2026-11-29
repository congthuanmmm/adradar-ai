-- Phase 2/3: landing analysis, multi-video patterns, watchlist, teams, API keys, contact form
create table if not exists public.teams (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  owner_id uuid not null references auth.users on delete cascade,
  invite_code text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.team_members (
  team_id uuid not null references public.teams on delete cascade,
  user_id uuid not null unique references auth.users on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  joined_at timestamptz not null default now(),
  primary key (team_id, user_id)
);

alter table public.boards add column if not exists team_id uuid references public.teams on delete set null;
create index if not exists boards_team_idx on public.boards (team_id);

create table if not exists public.landing_analyses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  url text not null,
  screenshot_url text,
  data jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists landing_user_idx on public.landing_analyses (user_id, created_at desc);

create table if not exists public.patterns (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  board_id uuid references public.boards on delete set null,
  item_ids uuid[] not null,
  data jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists patterns_user_idx on public.patterns (user_id, created_at desc);

create table if not exists public.watchlist (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  kind text not null check (kind in ('domain', 'page', 'keyword')),
  value text not null,
  label text not null,
  last_checked_at timestamptz,
  last_snapshot jsonb,
  created_at timestamptz not null default now(),
  unique (user_id, value)
);

create table if not exists public.watch_alerts (
  id uuid primary key default gen_random_uuid(),
  watch_id uuid not null references public.watchlist on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  kind text not null,
  title text not null,
  detail jsonb not null default '{}',
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index if not exists watch_alerts_user_idx on public.watch_alerts (user_id, created_at desc);

create table if not exists public.api_keys (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  name text not null,
  prefix text not null,
  key_hash text not null unique,
  created_at timestamptz not null default now(),
  last_used_at timestamptz,
  revoked_at timestamptz
);

create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text,
  email text not null,
  topic text not null,
  message text not null,
  ip_hash text,
  created_at timestamptz not null default now()
);

alter table public.teams enable row level security;
alter table public.team_members enable row level security;
alter table public.landing_analyses enable row level security;
alter table public.patterns enable row level security;
alter table public.watchlist enable row level security;
alter table public.watch_alerts enable row level security;
alter table public.api_keys enable row level security;
alter table public.contact_messages enable row level security;
