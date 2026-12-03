alter table public.categories
  add column if not exists is_pinned boolean not null default false;

grant update (is_pinned) on table public.categories to authenticated;
