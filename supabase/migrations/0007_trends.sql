create table if not exists public.trend_videos (
  id text primary key,
  category text not null,
  platform text not null,
  kind text not null check (kind in ('selling', 'channel')),
  views bigint not null default 0,
  product text,
  data jsonb not null,
  ads jsonb,
  scanned_at timestamptz not null default now()
);
create index if not exists trend_videos_cat_idx on public.trend_videos (category, views desc);
alter table public.trend_videos enable row level security;
