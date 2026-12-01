-- Research library: each search keeps the result ids it showed, plus a note and tags.
alter table public.searches add column if not exists results jsonb not null default '{}';
alter table public.searches add column if not exists note text;
alter table public.searches add column if not exists tags text[] not null default '{}';

-- Audience insights: AI summary of public comments on one or more videos. Raw comments and commenter names are not stored.
create table if not exists public.audience_insights (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  search_id uuid references public.searches on delete set null,
  key text not null,
  item_ids uuid[] not null,
  platforms text[] not null,
  comment_count int not null default 0,
  result jsonb not null,
  cost_usd numeric(10,5) not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists audience_insights_user_idx on public.audience_insights (user_id, created_at desc);
create index if not exists audience_insights_key_idx on public.audience_insights (user_id, key);
create index if not exists audience_insights_search_idx on public.audience_insights (search_id);
alter table public.audience_insights enable row level security;
drop policy if exists "own audience insights" on public.audience_insights;
create policy "own audience insights" on public.audience_insights for select using (auth.uid() = user_id);
