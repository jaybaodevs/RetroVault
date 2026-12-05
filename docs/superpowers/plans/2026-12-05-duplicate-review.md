# Duplicate Review Implementation Plan

> **For agentic workers:** Implement this plan task by task. Keep matching and archive behavior aligned with the approved design spec.

**Goal:** Help the user review active links that differ only by conservative URL variations and archive copies they choose to keep out of the active library.

**Architecture:** Add a pure duplicate-candidate normalizer/grouping helper that is separate from save-time URL normalization, a dedicated review page with a keeper selection per group, and a sidebar destination/count wired through the current in-memory resource list. Archive selected copies through the existing owner-scoped `setItemArchived` operation and refresh the library.

**Tech Stack:** TypeScript, React, Supabase JS client, existing RetroVault CSS, navigation, and RetroAlert confirmation.

**Spec:** `docs/superpowers/specs/2026-12-05-duplicate-review-design.md`

## Global Constraints

- Build a separate duplicate-candidate URL key; do not change stored URLs or save uniqueness behavior.
- Remove only `utm_*`, `gclid`, `dclid`, `fbclid`, `msclkid`, `mc_cid`, and `mc_eid` parameters (case-insensitive names).
- Keep other query parameters, their values/order, path case, and fragments.
- Scan active resources only and require at least two resources per group.
- Require an explicit keeper choice and confirmation; archive copies, never delete them.
- Use the existing owner-scoped Supabase update and RLS policies; add no schema changes.
- Do not add or run tests unless the user requests testing or verification.

## Review Focus

- Meaningful query values and fragments remain distinct even when the host/path match.
- Tracking parameter removal is case-insensitive and does not remove non-tracking parameters such as `ref` or `source`.
- Path case remains significant; one leading `www.` and a trailing slash on non-root paths are normalized.
- Archived resources never appear in duplicate candidates or inflate the sidebar count.
- Partial archive failures leave failed copies active and identify those resources in the group.

---

### Task 1: Add conservative URL candidate grouping

**Files:**
- Create: `src/features/duplicates/duplicateCandidates.ts`

**Interfaces:**
- `canonicalizeDuplicateUrl(url: string): { canonicalUrl: string; reasons: string[] } | null`
- `findDuplicateGroups(items: SavedItemWithCategories[]): DuplicateGroup[]`
- `DuplicateGroup = { canonicalUrl: string; reasons: string[]; items: SavedItemWithCategories[] }`

- [ ] Normalize protocol/host with `URL`, lowercase host, remove one `www.` prefix, and remove a trailing slash from non-root paths.
- [ ] Remove the exact known tracking parameter set (parameter names compared case-insensitively); preserve remaining query pairs/order, path case, and hash.
- [ ] Group only non-archived resources with equal canonical URLs, omit single-item groups, and provide human-readable reasons for the normalization applied.
- [ ] Build with `npm.cmd run build`; resolve type errors. Do not run tests unless requested.

### Task 2: Create the duplicate review page

**Files:**
- Create: `src/features/duplicates/DuplicateReviewPage.tsx`

**Interfaces:**
- `DuplicateReviewPage` receives `groups: DuplicateGroup[]` and `onArchiveCopies(ids: string[]): Promise<ArchiveCopiesResult>`.
- `ArchiveCopiesResult = { archivedIds: string[]; failures: Array<{ id: string; message: string }> }`.

- [ ] Show each group’s explanation, canonical URL, and its resources with original URL, collection, tags, favorite/queue indicators, and title.
- [ ] Require exactly one radio-selected keeper per group; disable archive action until selected.
- [ ] Use the existing RetroAlert confirmation and state the number of copies to archive.
- [ ] Archive only non-keeper IDs; report successful and failed items, and leave failures visible for another attempt.
- [ ] Add busy state and accessible announcements while each group is processed.
- [ ] Show a no-candidates state that explains the conservative matching rule.

### Task 3: Add sidebar navigation and connect archive actions

**Files:**
- Modify: `src/features/library/CategoryNav.tsx`
- Modify: `src/features/library/LibraryPage.tsx`

**Interfaces:**
- Add `duplicates` to `LibraryDestination` and optional `duplicateGroupCount?: number` to `CategoryNavProps`.
- `LibraryPage` derives `duplicateGroups` from active in-memory items and passes group count into `CategoryNav`.
- `archiveDuplicateCopies(ids: string[]): Promise<ArchiveCopiesResult>` calls `setItemArchived(id, true)` for each selected copy, gathers per-item results, and refreshes the library.

- [ ] Add **Duplicate Review** near **Backup & Restore** in the sidebar with a count of groups, not resources.
- [ ] Route the destination to the dedicated page and display its title/illustration.
- [ ] Keep group count and page groups sourced from the same selector result.
- [ ] After archive attempts, refresh library data so successful groups disappear and counts update.

### Task 4: Style and integrate the review flow

**Files:**
- Modify: `src/styles.css`

- [ ] Match the existing RetroVault card borders, hard shadows, typography, action colors, and both themes.
- [ ] Keep keeper selection clear, keyboard accessible, and screen-reader labeled.
- [ ] Wrap resource details and actions at narrow widths without horizontal overflow.
- [ ] Run `npm.cmd run build` and `git diff --check`; do not run tests unless requested.

## Execution Notes

- Keep candidate grouping independent from `normalizeUrl` and the existing saved URL unique constraint.
- Use the existing archive operation and do not add a migration.
- Preserve unrelated working-tree changes.
