-- Allow authenticated users to write the optional saved item flags used by the app.
-- These column grants do not bypass the existing saved_items owner RLS policies.
-- Safe to re-run from the Supabase SQL Editor.

alter table public.saved_items
  add column if not exists is_quick_access boolean not null default false;

grant insert (is_favorite, is_quick_access)
  on table public.saved_items to authenticated;
grant update (is_quick_access)
  on table public.saved_items to authenticated;
