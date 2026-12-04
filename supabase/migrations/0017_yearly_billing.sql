alter table public.profiles
  add column billing_interval text not null default 'month' check (billing_interval in ('month', 'year')),
  add column billing_paid_at timestamptz,
  add column annual_paid_start timestamptz,
  add column annual_paid_end timestamptz,
  add column credits_refresh_at timestamptz;

create index profiles_credits_refresh_idx on public.profiles (credits_refresh_at)
  where credits_refresh_at is not null;

-- Preserve the original RPC for backend versions deployed before this migration.
create function public.apply_subscription_order(
  p_order text, p_user uuid, p_plan text, p_searches int, p_teardowns int,
  p_sub text, p_reset boolean, p_interval text, p_paid_at timestamptz,
  p_period_start timestamptz, p_period_end timestamptz
)
returns boolean language plpgsql security definer set search_path = public set timezone = 'UTC' as $$
declare
  profile profiles%rowtype;
  reset_credits boolean;
begin
  select * into profile from profiles where id = p_user for update;
  if not found or p_paid_at < profile.billing_paid_at then return false; end if;
  if p_interval = 'year' and (p_period_start is null or p_period_end is null or p_period_end <= p_period_start) then
    raise exception 'Invalid paid annual period';
  end if;

  insert into billing_orders (order_id, user_id, plan) values (p_order, p_user, p_plan)
    on conflict do nothing;
  if not found then return false; end if;

  reset_credits := p_reset or (p_interval = 'year' and (profile.billing_interval <> 'year'
    or profile.polar_subscription_id is distinct from p_sub
    or profile.annual_paid_start is distinct from p_period_start));

  update profiles set
    plan = p_plan,
    search_credits = case when reset_credits then p_searches else greatest(search_credits, p_searches) end,
    teardown_credits = case when reset_credits then p_teardowns else greatest(teardown_credits, p_teardowns) end,
    polar_subscription_id = p_sub,
    billing_interval = p_interval,
    billing_paid_at = p_paid_at,
    plan_renews_at = coalesce(p_period_end, plan_renews_at),
    annual_paid_start = case when p_interval = 'year' then p_period_start end,
    annual_paid_end = case when p_interval = 'year' then p_period_end end,
    credits_refresh_at = case
      when p_interval <> 'year' then null
      when reset_credits then (
        select min(boundary)
        from generate_series(1, 11) as months(n)
        cross join lateral (select p_period_start + make_interval(months => n) as boundary) as dates
        where boundary > now() and boundary < p_period_end
      )
      else profile.credits_refresh_at
    end
  where id = p_user;
  return true;
end $$;

create function public.refresh_annual_credits(p_limits jsonb)
returns int language plpgsql security definer set search_path = public set timezone = 'UTC' as $$
declare
  refreshed int;
begin
  update profiles p set
    search_credits = (p_limits -> p.plan ->> 'searches')::int,
    teardown_credits = (p_limits -> p.plan ->> 'teardowns')::int,
    credits_refresh_at = (
      select min(boundary)
      from generate_series(1, 11) as months(n)
      cross join lateral (select p.annual_paid_start + make_interval(months => n) as boundary) as dates
      where boundary > now() and boundary < p.annual_paid_end
    )
  where p.billing_interval = 'year' and p.polar_subscription_id is not null
    and p.credits_refresh_at <= now() and now() < p.annual_paid_end
    and p_limits ? p.plan;
  get diagnostics refreshed = row_count;
  return refreshed;
end $$;

revoke execute on function public.apply_subscription_order(text, uuid, text, int, int, text, boolean, text, timestamptz, timestamptz, timestamptz) from public, anon, authenticated;
grant execute on function public.apply_subscription_order(text, uuid, text, int, int, text, boolean, text, timestamptz, timestamptz, timestamptz) to service_role;
revoke execute on function public.refresh_annual_credits(jsonb) from public, anon, authenticated;
grant execute on function public.refresh_annual_credits(jsonb) to service_role;
