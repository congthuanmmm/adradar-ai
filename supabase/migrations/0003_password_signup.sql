alter table public.profiles alter column search_credits set default 3;
alter table public.profiles alter column teardown_credits set default 2;

create table if not exists public.signups (
  id bigserial primary key,
  ip_hash text not null,
  created_at timestamptz not null default now()
);
create index if not exists signups_ip_created_idx on public.signups (ip_hash, created_at);
alter table public.signups enable row level security;
