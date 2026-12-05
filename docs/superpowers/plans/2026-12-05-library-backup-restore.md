# Library Backup & Restore Implementation Plan

> **For agentic workers:** Implement this plan task by task. Keep the file format and import behavior aligned with the linked design spec.

**Goal:** Let a signed-in user download a complete JSON copy of their RetroVault library and safely merge a validated backup into their current account.

**Architecture:** Add a pure versioned backup parser/serializer, a restore orchestrator built on existing owner-scoped category, tag, and item services, and a dedicated page connected through the current library destination/sidebar. Restore validates the full file before writing, matches names and normalized URLs, preserves matching resources, and creates missing rows through the authenticated Supabase client.

**Tech Stack:** TypeScript, React, Supabase JS client, existing RetroVault CSS and icon components.

**Spec:** `docs/superpowers/specs/2026-12-05-library-backup-restore-design.md`

## Global Constraints

- Do not include Supabase owner IDs, auth tokens, project URL, or API keys in the backup.
- Restore runs only under the currently signed-in account and uses existing RLS-scoped operations.
- Existing matching resources are preserved; import never deletes existing data.
- Validate required fields, supported version, URL protocol, name/title limits, array sizes, and relationship references before writing.
- Do not restore database IDs or original created/updated timestamps.
- Do not add or run tests unless the user requests testing or verification.
- Do not weaken or bypass row-level security.

## Review Focus

- Malformed or future-version JSON must be rejected before any database write.
- Duplicate URLs must not overwrite any existing fields or relationships.
- Matching built-in queue categories must be resolved by purpose even if renamed.
- Invalid or cross-referenced category/tag backup references must fail validation before import.
- Large files must be bounded and must not freeze the page.

---

### Task 1: Define and validate the backup format

**Files:**
- Create: `src/features/backup/backupFormat.ts`
- Create: `src/features/backup/backupFormat.test.ts` is intentionally omitted unless the user asks to add tests.

**Interfaces:**
- Produces `BACKUP_FORMAT_VERSION: 1`, `VaultBackup`, `BackupPreview`, `parseVaultBackup(value: unknown): VaultBackup`, `buildVaultBackup(data, exportedAt): VaultBackup`, and `summarizeVaultBackup(backup): BackupPreview`.
- Uses exported `SavedItemWithCategories`, `Category`, and `Tag` types without database owner IDs.

- [x] Define backup-local collection/tag references and a versioned JSON shape for collections, tags, items, favorite/archive/quick-access state, one main collection, and independent Watch Later / Read Later membership and completion.
- [x] Serialize all dates as ISO strings or null; map relationships using backup-local references, not database IDs.
- [x] Parse untrusted JSON and reject unsupported versions, invalid fields/protocols, duplicate local references, broken references, and files beyond the documented size/count bounds.
- [x] Produce an import preview containing resource, collection, tag, and relationship counts.

### Task 2: Build export data and download the JSON backup

**Files:**
- Create: `src/features/backup/backupService.ts`
- Create: `src/features/backup/downloadBackup.ts`
- Modify: `src/features/library/LibraryPage.tsx`

**Interfaces:**
- `createVaultBackup(): Promise<VaultBackup>` loads current user data through `listItems()`, `listCategories()`, and `listTags()`.
- `downloadVaultBackup(backup: VaultBackup): void` creates and revokes a browser object URL.

- [x] Map the current user's complete collections, tags, active and archived resources, favorites, quick-access flags, main collection, independent Watch Later / Read Later memberships, tags, and queue completion state into the backup format.
- [x] Exclude owner IDs and Supabase configuration.
- [x] Download `retrovault-backup-YYYY-MM-DD.json` with UTF-8 JSON and revoke the temporary object URL after download.

### Task 3: Implement validated merge-only restore

**Files:**
- Modify: `src/features/backup/backupService.ts`
- Modify: `src/features/items/itemService.ts` only if an existing owner-scoped service operation is insufficient.

**Interfaces:**
- `restoreVaultBackup(backup: VaultBackup): Promise<RestoreSummary>` returns created, already-existing, and failed counts with human-readable record errors.
- `RestoreSummary` has counts for resources, collections, tags, and relationships.

- [x] Ensure built-in queue categories exist; resolve built-ins by purpose and custom collections by trimmed, case-insensitive name. Create missing collections and retain imported pin state only on newly created collections.
- [x] Resolve tags by trimmed, case-insensitive name; create missing tags and retain imported pin state only for new tags.
- [x] Normalize imported URLs with the existing URL utility and compare to the current user's resources before writes; leave existing resource rows and relationships unchanged.
- [x] Create missing resources through `restoreItemIfMissing` with the main collection and tags, then add Watch Later / Read Later membership independently and apply archived/completion state using existing owner-scoped service functions.
- [x] Process items sequentially within validated file/count bounds, collect per-record failures, and ensure retrying the same file does not create duplicate rows.
- [x] Confirm current SQL grants cover these operations; no schema change was required.

### Task 4: Add the Backup & Restore destination and page

**Files:**
- Create: `src/features/backup/BackupPage.tsx`
- Modify: `src/features/library/CategoryNav.tsx`
- Modify: `src/features/library/LibraryPage.tsx`

**Interfaces:**
- `BackupPage` receives current items/categories/tags or typed callbacks for export and restore, following existing page composition patterns.
- Add `backup` to `LibraryDestination` and route it to the dedicated content area.

- [x] Add the **Backup & Restore** sidebar destination near the existing footer/account links.
- [x] Show separate **Download a backup** and **Restore from a backup** sections with concise descriptions.
- [x] Export button starts the local JSON download and reports errors in the app's existing alert pattern.
- [x] File selection parses locally and displays preview counts plus the signed-in target account before enabling restore.
- [x] Require an explicit confirmation describing merge-only behavior; show a completion summary and per-record failures after restore.
- [x] Reset selected file and preview when canceled, after successful restore, or when the page is closed.

### Task 5: Style and integrate the backup experience

**Files:**
- Modify: `src/styles.css`
- Modify: `src/features/library/LibraryPage.tsx` if responsive layout hooks are needed.

- [x] Match the RetroVault retro-brutalist cards, colors, typography, hard shadows, focus rings, and light/dark themes.
- [x] Make file selection, preview, confirmation, restore progress, and results usable by keyboard and screen readers.
- [x] Ensure layout wraps on narrow screens without horizontal overflow.
- [x] Build with `npm.cmd run build`; resolve TypeScript and production build errors. No tests were run.

## Execution Notes

- Keep implementation in the current branch and preserve unrelated working-tree changes.
- No SQL migration is expected; if implementation reveals a missing permission, pause and revise the approved design before changing Supabase policy/grants.
- Duplicate review/cleanup remains a separate follow-up after backup and restore are complete.
