create table if not exists public.free_uses (
  id bigserial primary key,
  tool text not null,
  ip_hash text not null,
  created_at timestamptz not null default now()
);
create index if not exists free_uses_tool_ip_created_idx on public.free_uses (tool, ip_hash, created_at);
alter table public.free_uses enable row level security;
