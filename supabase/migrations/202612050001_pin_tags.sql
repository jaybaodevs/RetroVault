-- Add private sidebar pinning for tags. Existing owner RLS policies scope updates.
-- Rollback (manual): revoke update (is_pinned) on public.tags from authenticated;
-- alter table public.tags drop column if exists is_pinned;

alter table public.tags
  add column if not exists is_pinned boolean not null default false;

grant update (is_pinned) on table public.tags to authenticated;
