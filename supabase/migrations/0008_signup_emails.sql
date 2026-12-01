-- One free trial per inbox: Gmail dots and +tags map to the same canonical address.
create table if not exists public.signup_emails (
  canonical text primary key,
  user_id uuid references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.signup_emails enable row level security;

insert into public.signup_emails (canonical, user_id)
select case
    when split_part(lower(email), '@', 2) in ('gmail.com', 'googlemail.com')
      then replace(split_part(split_part(lower(email), '@', 1), '+', 1), '.', '') || '@gmail.com'
    else split_part(split_part(lower(email), '@', 1), '+', 1) || '@' || split_part(lower(email), '@', 2)
  end,
  id
from auth.users
where email is not null
on conflict (canonical) do nothing;
