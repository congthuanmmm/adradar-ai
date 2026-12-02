-- Shopify product tracker: daily price and stock checks for products a paid user tracks.
create table if not exists public.product_tracks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  url text not null,
  domain text not null,
  title text not null,
  image text,
  last_checked_at timestamptz,
  last_snapshot jsonb,
  history jsonb not null default '[]',
  created_at timestamptz not null default now(),
  unique (user_id, url)
);
create index if not exists product_tracks_checked_idx on public.product_tracks (last_checked_at nulls first);

create table if not exists public.product_alerts (
  id uuid primary key default gen_random_uuid(),
  track_id uuid not null references public.product_tracks on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  kind text not null,
  title text not null,
  detail jsonb not null default '{}',
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index if not exists product_alerts_user_idx on public.product_alerts (user_id, created_at desc);

alter table public.product_tracks enable row level security;
alter table public.product_alerts enable row level security;
