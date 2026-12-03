# RetroVault Navigation, Tags, Favorites, and Archive Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the approved Home/All Resources navigation, reusable tags, favorites, and reversible archiving while preserving the private per-user vault.

**Architecture:** Extend the existing saved-item model with favorite/archive fields and add owner-scoped tag and item-tag tables. Keep category and queue behavior intact. Add a view selector to the library page, small tag services, and focused UI controls in the sidebar, add/edit form, and saved-link rows.

**Tech Stack:** TypeScript, React, Supabase JavaScript client, PostgreSQL, CSS.

**Spec:** `docs/superpowers/specs/2026-12-03-retrovault-navigation-tags-favorites-archive.md`

## Global constraints

- Keep all rows and associations scoped to `auth.uid()` with RLS and owner-composite foreign keys.
- All Resources, Home, Favorites, category views, tag views, and active queues exclude archived resources; Archive can restore them.
- Archiving preserves categories, tags, favorite state, notes, and per-category queue completion.
- Do not alter sign-in behavior or use a service-role key in the browser.
- Create a migration for the user to apply; do not mutate the hosted project.
- Do not add or run tests/build commands as part of this implementation unless requested.

## Review focus

- A favorite that is archived stays favorited and returns to Favorites when restored.
- An archived Watch Later/Read Later item retains its completion timestamp and returns to the correct active/completed queue after restore.
- A tag shared by several links remains until explicitly deleted; deleting a tag removes only its associations.
- Search and category/tag filters combine without leaking archived links into active views.
- Duplicate tag names differing only by case are rejected within one owner while another owner may use the same name.

## File map

- Create `supabase/migrations/202612030002_add_tags_favorites_archive.sql` for additive columns, tables, indexes, grants, and RLS policies.
- Modify `src/lib/database.types.ts` for `tags`, `item_tags`, `is_favorite`, and `archived_at`.
- Create `src/features/tags/tagService.ts` for owner-scoped tag list/create/rename/delete operations.
- Modify `src/features/items/itemService.ts` for tag hydration/association plus favorite/archive updates.
- Modify `src/features/library/ItemForm.tsx` and `ItemList.tsx` for tag assignment, favorite, archive, and restore controls.
- Modify `src/features/library/LibraryPage.tsx`, `CategoryNav.tsx`, and selectors for Home, All Resources, category, tag, Favorites, and Archive views.
- Update `src/styles.css`, `DESIGN.md`, `.impeccable/design-full.md`, and `.impeccable/design.json` for the added navigation and item states.
- Update `docs/setup.md` with the new migration application step.

## Tasks

### Task 1: Add owner-scoped tag and item state schema

**Files:** Create the migration; modify `src/lib/database.types.ts`.

- [x] Add `saved_items.is_favorite boolean not null default false` and `saved_items.archived_at timestamptz` idempotently.
- [x] Create `tags` with owner/name constraints and `item_tags` with owner-composite foreign keys, lookup indexes, RLS, owner policies, and authenticated grants.
- [x] Limit authenticated updates on `saved_items` to the new favorite/archive columns in addition to current editable fields.
- [x] Keep migration statements safe to rerun in SQL Editor.
- [x] Document the user's one-time migration application in `docs/setup.md`.

### Task 2: Extend saved item and tag services

**Files:** Create `src/features/tags/tagService.ts`; modify `src/features/items/itemService.ts`.

- [x] Map `is_favorite` to `isFavorite`, `archived_at` to `archivedAt`, and item/tag associations to `tags` on each saved item.
- [x] Add `tagIds` to save/update inputs; diff tag associations on edit without touching category membership or queue completion.
- [x] Add tag CRUD with trimmed names and owner-scoped database requests.
- [x] Add `setItemFavorite(id, value)` and `setItemArchived(id, value)` operations.
- [x] Preserve existing duplicate-URL and category behavior.

### Task 3: Add tag entry to add/edit flow

**Files:** Modify `src/features/library/ItemForm.tsx` and its parent props in `LibraryPage.tsx`.

- [x] Load and display existing tags as selectable chips.
- [x] Add an inline create-tag field; selecting a newly created tag applies it to the current link.
- [x] On edit, preselect existing tags and preserve tags unless the user changes them.
- [x] Show validation and service errors inline with labels and keyboard focus intact.

### Task 4: Add Home and resource view navigation

**Files:** Modify `src/features/library/CategoryNav.tsx`, `LibraryPage.tsx`, `librarySelectors.ts`, and `styles.css`.

- [x] Add explicit Home and All Resources destinations, preserving Collections as the category section.
- [x] Add a Tags section with dynamic tag names, counts, plus-to-create, and click-to-filter behavior.
- [x] Add Favorites and Archive destinations with real counts.
- [x] Home shows actual resource/category/tag/favorite summaries, queue shortcuts, collection shortcuts, and recent active links.
- [x] All Resources lists all active links and supports search, category, and tag filtering.
- [x] Exclude archived links from all active views and their counts.

### Task 5: Add favorite and archive row actions

**Files:** Modify `src/features/library/ItemList.tsx`, item row components, and `styles.css`.

- [x] Add a labeled favorite toggle that updates `is_favorite` and refreshes list state.
- [x] Add Archive for active rows and Restore for archived rows.
- [x] Keep archived metadata, tag/category membership, and queue completion unchanged.
- [x] Ensure errors are announced and action focus states remain visible.

### Task 6: Final source review and setup handoff

**Files:** Review modified source, migration, docs, and design references.

- [x] Review migration ownership constraints, grants, and RLS against Supabase's current guidance.
- [ ] Run `impeccable detect --json --changed` and resolve material findings. The CLI is not installed/available in this environment.
- [x] Parse the TypeScript database map and migration text statically; typecheck with `tsc --noEmit` without running tests/build.
- [x] Report that the migration still needs to be applied in the user's Supabase project before the new features can load.
