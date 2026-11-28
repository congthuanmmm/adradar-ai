with keep as (
  select distinct on (user_id, item_id) id, user_id, item_id from public.teardowns order by user_id, item_id, created_at
)
update public.briefs b set teardown_id = k.id
  from public.teardowns t join keep k on k.user_id = t.user_id and k.item_id = t.item_id
  where b.teardown_id = t.id and t.id <> k.id;
delete from public.teardowns t using public.teardowns d
  where t.user_id = d.user_id and t.item_id = d.item_id and t.created_at > d.created_at;
create unique index if not exists teardowns_user_item_key on public.teardowns (user_id, item_id);
