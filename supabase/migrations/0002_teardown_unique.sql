delete from public.teardowns t using public.teardowns d
  where t.user_id = d.user_id and t.item_id = d.item_id and t.created_at > d.created_at;
create unique index if not exists teardowns_user_item_key on public.teardowns (user_id, item_id);
