-- Removes a password without touching sessions (admin password updates revoke every session, including the caller's).
create or replace function public.clear_password(uid uuid) returns void
language sql security definer set search_path = public, auth as $$
  update auth.users set encrypted_password = '' where id = uid;
$$;
revoke execute on function public.clear_password(uuid) from public, anon, authenticated;
grant execute on function public.clear_password(uuid) to service_role;
