-- Add reusable tags, per-item favorites, and reversible archiving.
-- This additive migration is safe to run again from the Supabase SQL Editor.

alter table public.saved_items
  add column if not exists is_favorite boolean not null default false,
  add column if not exists archived_at timestamptz;

create index if not exists saved_items_owner_active_updated_idx
  on public.saved_items (owner_id, updated_at desc)
  where archived_at is null;

create index if not exists saved_items_owner_active_favorites_idx
  on public.saved_items (owner_id, updated_at desc)
  where archived_at is null and is_favorite;

create table if not exists public.tags (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (name = btrim(name) and char_length(name) between 1 and 60),
  created_at timestamptz not null default now(),
  unique (owner_id, id)
);

create unique index if not exists tags_owner_name_lower_uidx
  on public.tags (owner_id, lower(name));

create table if not exists public.item_tags (
  owner_id uuid not null references auth.users (id) on delete cascade,
  saved_item_id uuid not null,
  tag_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (saved_item_id, tag_id),
  unique (owner_id, saved_item_id, tag_id),
  foreign key (owner_id, saved_item_id)
    references public.saved_items (owner_id, id) on delete cascade,
  foreign key (owner_id, tag_id)
    references public.tags (owner_id, id) on delete cascade
);

create index if not exists item_tags_owner_tag_idx
  on public.item_tags (owner_id, tag_id);

create index if not exists item_tags_owner_item_idx
  on public.item_tags (owner_id, saved_item_id);

alter table public.tags enable row level security;
alter table public.item_tags enable row level security;

revoke all on table public.tags, public.item_tags from anon, authenticated;
grant select, delete on table public.tags to authenticated;
grant insert (owner_id, name) on public.tags to authenticated;
grant update (name) on public.tags to authenticated;
grant select, delete on table public.item_tags to authenticated;
grant insert (owner_id, saved_item_id, tag_id) on public.item_tags to authenticated;
grant update (is_favorite, archived_at) on table public.saved_items to authenticated;

drop policy if exists tags_select_own on public.tags;
create policy tags_select_own
  on public.tags for select to authenticated
  using ((select auth.uid()) = owner_id);

drop policy if exists tags_insert_own on public.tags;
create policy tags_insert_own
  on public.tags for insert to authenticated
  with check ((select auth.uid()) = owner_id);

drop policy if exists tags_update_own on public.tags;
create policy tags_update_own
  on public.tags for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

drop policy if exists tags_delete_own on public.tags;
create policy tags_delete_own
  on public.tags for delete to authenticated
  using ((select auth.uid()) = owner_id);

drop policy if exists item_tags_select_own on public.item_tags;
create policy item_tags_select_own
  on public.item_tags for select to authenticated
  using ((select auth.uid()) = owner_id);

drop policy if exists item_tags_insert_own on public.item_tags;
create policy item_tags_insert_own
  on public.item_tags for insert to authenticated
  with check ((select auth.uid()) = owner_id);

drop policy if exists item_tags_delete_own on public.item_tags;
create policy item_tags_delete_own
  on public.item_tags for delete to authenticated
  using ((select auth.uid()) = owner_id);
