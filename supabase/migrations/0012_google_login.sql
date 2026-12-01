-- Public sign-ups are open only for Google. Email accounts are created by /api/signup (admin API, which skips this hook).
create or replace function public.hook_before_user_created(event jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if event->'user'->'app_metadata'->>'provider' = 'google' then
    return '{}'::jsonb;
  end if;
  return jsonb_build_object('error', jsonb_build_object('http_code', 403, 'message', 'Create your account at viralowl.app/login'));
end; $$;
grant execute on function public.hook_before_user_created(jsonb) to supabase_auth_admin;
revoke execute on function public.hook_before_user_created(jsonb) from authenticated, anon, public;
drop table if exists public._hook_log;

create or replace function public.canonical_email(email text) returns text
language sql immutable as $$
  select case
    when split_part(lower(email), '@', 2) in ('gmail.com', 'googlemail.com')
      then replace(split_part(split_part(lower(email), '@', 1), '+', 1), '.', '') || '@gmail.com'
    when split_part(lower(email), '@', 2) in ('outlook.com', 'hotmail.com', 'live.com', 'icloud.com', 'me.com', 'proton.me', 'protonmail.com', 'fastmail.com')
      then split_part(split_part(lower(email), '@', 1), '+', 1) || '@' || split_part(lower(email), '@', 2)
    else lower(email)
  end $$;

-- The trial is decided here for every sign-up path: the first account of an inbox claims it.
-- /api/signup pre-inserts the claim with user_id null; this takes it over. A claim owned by another user means no trial.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare claimed uuid;
begin
  if new.email is not null then
    insert into public.signup_emails (canonical, user_id) values (public.canonical_email(new.email), new.id)
    on conflict (canonical) do update set user_id = excluded.user_id where public.signup_emails.user_id is null
    returning user_id into claimed;
  end if;
  if claimed is null then
    insert into public.profiles (id, email, search_credits, teardown_credits) values (new.id, new.email, 0, 0) on conflict do nothing;
  else
    insert into public.profiles (id, email) values (new.id, new.email) on conflict do nothing;
  end if;
  return new;
end; $$;

-- Set once the first Google sign-in has been processed by /api/auth/oauth.
alter table public.profiles add column if not exists oauth_setup_at timestamptz;
