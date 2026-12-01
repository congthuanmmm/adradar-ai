-- Accounts created for an already-claimed inbox start with no trial credits, atomically with the user row.
-- GoTrue writes app_metadata after the insert, so the flag travels in user_metadata (public signups are disabled).
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.raw_user_meta_data->>'trial' = 'false' then
    insert into public.profiles (id, email, search_credits, teardown_credits) values (new.id, new.email, 0, 0) on conflict do nothing;
  else
    insert into public.profiles (id, email) values (new.id, new.email) on conflict do nothing;
  end if;
  return new;
end; $$;
