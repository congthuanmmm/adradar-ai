-- Polar subscriptions. Plans and credits change only through the webhook (service role).
alter table public.profiles
  add column if not exists polar_customer_id text,
  add column if not exists polar_subscription_id text,
  add column if not exists plan_renews_at timestamptz,
  add column if not exists plan_cancels boolean not null default false;

create table if not exists public.billing_orders (
  order_id text primary key,
  user_id uuid not null references auth.users on delete cascade,
  plan text not null,
  created_at timestamptz not null default now()
);
alter table public.billing_orders enable row level security;

-- Applies a paid Polar order once. New periods reset credits to the plan quota; mid-cycle upgrades never lower them.
create or replace function public.apply_paid_order(p_order text, p_user uuid, p_plan text, p_searches int, p_teardowns int, p_sub text, p_reset boolean)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  insert into billing_orders (order_id, user_id, plan) values (p_order, p_user, p_plan) on conflict do nothing;
  if not found then return false; end if;
  update profiles set
    plan = p_plan,
    search_credits = case when p_reset then p_searches else greatest(search_credits, p_searches) end,
    teardown_credits = case when p_reset then p_teardowns else greatest(teardown_credits, p_teardowns) end,
    polar_subscription_id = coalesce(p_sub, polar_subscription_id)
  where id = p_user;
  return true;
end $$;
revoke execute on function public.apply_paid_order(text, uuid, text, int, int, text, boolean) from public, anon, authenticated;
grant execute on function public.apply_paid_order(text, uuid, text, int, int, text, boolean) to service_role;
