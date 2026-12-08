-- Affiliate program. Every table is service-role only: RLS on, no policies.
create table public.affiliates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users on delete cascade,
  code text not null unique check (code ~ '^[a-z0-9][a-z0-9-]{1,31}$'),
  paypal_email text not null,
  rate numeric not null default 0.30 check (rate > 0 and rate <= 1),
  months int not null default 12 check (months > 0),
  status text not null default 'active' check (status in ('active', 'paused')),
  created_at timestamptz not null default now()
);

create table public.affiliate_clicks (
  affiliate_id uuid not null references public.affiliates on delete cascade,
  day date not null default current_date,
  ip_hash text not null,
  primary key (affiliate_id, day, ip_hash)
);

create table public.referrals (
  user_id uuid primary key references auth.users on delete cascade,
  affiliate_id uuid not null references public.affiliates on delete cascade,
  first_paid_at timestamptz,
  created_at timestamptz not null default now()
);
create index referrals_affiliate_idx on public.referrals (affiliate_id);

create table public.affiliate_payouts (
  id uuid primary key default gen_random_uuid(),
  affiliate_id uuid not null references public.affiliates on delete cascade,
  amount_cents int not null,
  paypal_email text not null,
  note text,
  paid_at timestamptz not null default now()
);

create table public.affiliate_commissions (
  id uuid primary key default gen_random_uuid(),
  affiliate_id uuid not null references public.affiliates on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  order_id text not null unique,
  base_cents int not null default 0,
  amount_cents int not null,
  currency text not null default 'usd',
  status text not null default 'pending' check (status in ('pending', 'paid')),
  payout_id uuid references public.affiliate_payouts,
  created_at timestamptz not null default now()
);
create index affiliate_commissions_affiliate_idx on public.affiliate_commissions (affiliate_id, status);

alter table public.affiliates enable row level security;
alter table public.affiliate_clicks enable row level security;
alter table public.referrals enable row level security;
alter table public.affiliate_payouts enable row level security;
alter table public.affiliate_commissions enable row level security;

-- Pays out every pending commission of an affiliate in one transaction; refuses below the minimum.
create function public.pay_affiliate(p_affiliate uuid, p_min int, p_note text)
returns int language plpgsql security definer set search_path = public as $$
declare
  total int;
  email text;
  payout uuid;
begin
  select paypal_email into email from affiliates where id = p_affiliate for update;
  if not found then raise exception 'Affiliate not found'; end if;
  select coalesce(sum(amount_cents), 0) into total from affiliate_commissions where affiliate_id = p_affiliate and status = 'pending';
  if total < p_min then return 0; end if;
  insert into affiliate_payouts (affiliate_id, amount_cents, paypal_email, note) values (p_affiliate, total, email, p_note) returning id into payout;
  update affiliate_commissions set status = 'paid', payout_id = payout where affiliate_id = p_affiliate and status = 'pending';
  return total;
end $$;
revoke execute on function public.pay_affiliate(uuid, int, text) from public, anon, authenticated;
grant execute on function public.pay_affiliate(uuid, int, text) to service_role;
