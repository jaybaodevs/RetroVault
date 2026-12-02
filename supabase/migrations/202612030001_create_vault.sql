create table public.categories (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (btrim(name) <> ''),
  purpose text check (purpose in ('watch_later', 'read_later', 'github_repos', 'ai_skills')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, id)
);

create unique index categories_owner_name_lower_uidx
  on public.categories (owner_id, lower(name));

create unique index categories_owner_purpose_uidx
  on public.categories (owner_id, purpose)
  where purpose is not null;

create table public.saved_items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (btrim(title) <> ''),
  url text not null check (url ~* '^https?://'),
  url_normalized text not null check (url_normalized ~* '^https?://'),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, id),
  unique (owner_id, url_normalized)
);

create table public.item_categories (
  owner_id uuid not null references auth.users (id) on delete cascade,
  saved_item_id uuid not null,
  category_id uuid not null,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  primary key (saved_item_id, category_id),
  unique (owner_id, saved_item_id, category_id),
  foreign key (owner_id, saved_item_id)
    references public.saved_items (owner_id, id) on delete cascade,
  foreign key (owner_id, category_id)
    references public.categories (owner_id, id) on delete cascade
);

create index item_categories_owner_category_idx
  on public.item_categories (owner_id, category_id);

create index item_categories_owner_item_idx
  on public.item_categories (owner_id, saved_item_id);

alter table public.categories enable row level security;
alter table public.saved_items enable row level security;
alter table public.item_categories enable row level security;

revoke all on table public.categories, public.saved_items, public.item_categories
  from anon, authenticated;

grant select, insert, delete on table public.categories to authenticated;
grant update (name) on table public.categories to authenticated;
grant insert (owner_id, name, purpose) on table public.categories to authenticated;

grant select, delete on table public.saved_items to authenticated;
grant insert (owner_id, title, url, url_normalized, notes) on table public.saved_items to authenticated;
grant update (title, url, url_normalized, notes, updated_at) on table public.saved_items to authenticated;

grant select, delete on table public.item_categories to authenticated;
grant insert (owner_id, saved_item_id, category_id) on table public.item_categories to authenticated;
grant update (completed_at) on table public.item_categories to authenticated;

create policy categories_select_own
  on public.categories for select to authenticated
  using ((select auth.uid()) = owner_id);

create policy categories_insert_own
  on public.categories for insert to authenticated
  with check ((select auth.uid()) = owner_id);

create policy categories_update_own
  on public.categories for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

create policy categories_delete_own_custom
  on public.categories for delete to authenticated
  using (
    (select auth.uid()) = owner_id
    and (purpose is null or purpose not in ('watch_later', 'read_later'))
  );

create policy saved_items_select_own
  on public.saved_items for select to authenticated
  using ((select auth.uid()) = owner_id);

create policy saved_items_insert_own
  on public.saved_items for insert to authenticated
  with check ((select auth.uid()) = owner_id);

create policy saved_items_update_own
  on public.saved_items for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

create policy saved_items_delete_own
  on public.saved_items for delete to authenticated
  using ((select auth.uid()) = owner_id);

create policy item_categories_select_own
  on public.item_categories for select to authenticated
  using ((select auth.uid()) = owner_id);

create policy item_categories_insert_own
  on public.item_categories for insert to authenticated
  with check (
    (select auth.uid()) = owner_id
    and exists (
      select 1 from public.saved_items item
      where item.id = saved_item_id and item.owner_id = (select auth.uid())
    )
    and exists (
      select 1 from public.categories category
      where category.id = category_id and category.owner_id = (select auth.uid())
    )
  );

create policy item_categories_update_own
  on public.item_categories for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check (
    (select auth.uid()) = owner_id
    and exists (
      select 1 from public.saved_items item
      where item.id = saved_item_id and item.owner_id = (select auth.uid())
    )
    and exists (
      select 1 from public.categories category
      where category.id = category_id and category.owner_id = (select auth.uid())
    )
  );

create policy item_categories_delete_own
  on public.item_categories for delete to authenticated
  using ((select auth.uid()) = owner_id);

create or replace function public.guard_queue_completion()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  if new.completed_at is not null and not exists (
    select 1
    from public.categories category
    where category.id = new.category_id
      and category.owner_id = new.owner_id
      and category.purpose in ('watch_later', 'read_later')
  ) then
    raise exception 'Completion is only supported for Watch Later and Read Later categories'
      using errcode = '23514';
  end if;

  return new;
end;
$function$;

create trigger item_categories_guard_queue_completion
  before insert or update of completed_at, category_id
  on public.item_categories
  for each row execute function public.guard_queue_completion();

create or replace function public.ensure_default_categories()
returns setof public.categories
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  current_owner uuid := auth.uid();
begin
  if current_owner is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  insert into public.categories (owner_id, name, purpose)
  values
    (current_owner, 'Watch Later', 'watch_later'),
    (current_owner, 'Read Later', 'read_later'),
    (current_owner, 'GitHub Repos', 'github_repos'),
    (current_owner, 'AI Skills', 'ai_skills')
  on conflict (owner_id, purpose) where purpose is not null do nothing;

  return query
    select category.*
    from public.categories category
    where category.owner_id = current_owner
      and category.purpose is not null
    order by category.purpose;
end;
$function$;

revoke all on function public.ensure_default_categories() from public, anon;
grant execute on function public.ensure_default_categories() to authenticated;
