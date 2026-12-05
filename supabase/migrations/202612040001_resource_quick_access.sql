-- Add private per-resource Quick Access pins to the existing saved item model.
-- The existing saved_items owner RLS policies continue to scope all reads and writes.
-- Rollback (manual): revoke update (is_quick_access) on public.saved_items from authenticated;
-- alter table public.saved_items drop column if exists is_quick_access;

alter table public.saved_items
  add column if not exists is_quick_access boolean not null default false;

grant update (is_quick_access) on public.saved_items to authenticated;
grant insert (is_quick_access) on public.saved_items to authenticated;
