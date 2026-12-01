-- Searches saved before snapshots existed have results = null; a snapshot with no results is {}.
alter table public.searches alter column results drop not null;
alter table public.searches alter column results drop default;
update public.searches set results = null where results = '{}'::jsonb;

-- Failed insight runs are kept (ok = false) so they count toward the daily limit.
alter table public.audience_insights add column if not exists ok boolean not null default true;
