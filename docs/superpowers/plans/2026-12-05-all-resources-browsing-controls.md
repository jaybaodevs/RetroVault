# All Resources Browsing Controls Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add local sort and filter controls to All Resources so the user can narrow and order a growing saved-link list.

**Architecture:** Keep the UI controls in a small controlled React component and keep selection/sorting in `LibraryPage` and `librarySelectors`. All filtering remains client-side against already-loaded resources; no database schema change or new dependency is needed.

**Tech Stack:** TypeScript, React, existing CSS, existing client-side library selectors.

**Spec:** `docs/superpowers/specs/2026-12-05-all-resources-browsing-controls-design.md`

## Global Constraints

- Only show the controls on All Resources.
- Default to newest first; do not persist the control state.
- Combine search, collection, tag, and favorite filters.
- Keep archived resources in Archive, not All Resources.
- Preserve existing theme, typography, visual style, and responsive layout.
- Do not add tests or run test commands unless requested; verify with the production build and diff checks.

## Review Focus

- Empty library versus a filter with zero matches: preserve distinct empty states.
- “No collection” filter: match only resources with no collection assignment.
- Combined filters and search: every active condition must match.
- Archived resources: must remain absent from All Resources.
- Narrow screens and long collection/tag names: controls must wrap without horizontal overflow.

---

### Task 1: Add All Resources browsing controls

**Files:**
- Create: `src/features/library/ResourceBrowseControls.tsx`
- Modify: `src/features/library/LibraryPage.tsx`
- Modify: `src/features/library/librarySelectors.ts`
- Modify: `src/styles.css`

**Interfaces:**
- `ResourceSort = 'newest' | 'oldest' | 'title-asc' | 'title-desc'` in `librarySelectors.ts`.
- `sortItems(items: SavedItemWithCategories[], sort: ResourceSort): SavedItemWithCategories[]` in `librarySelectors.ts`.
- `ResourceBrowseControls` receives `categories`, `tags`, `sort`, `collectionId`, `tagId`, and `favoritesOnly`, plus matching change callbacks and `onClearFilters`.
- Use `'all'` as the unfiltered collection/tag selection and `'none'` as the no-collection selection.

- [x] Add local state in `LibraryPage` for sort, collection, tag, and favorites-only. Reset these values when leaving All Resources.
- [x] Extend `filterItems` so the no-collection selection excludes resources that have any collection assignment; combine it with the existing search, tag, and favorite conditions.
- [x] Add `sortItems` with newest first as default, oldest first, title A–Z, and title Z–A. Use case-insensitive title ordering.
- [x] Create the controlled toolbar with labeled native selects, a Favorites-only checkbox/toggle, and a Clear filters action. Clear filters resets collection, tag, and favorites while preserving sort and search.
- [x] Render the toolbar only for All Resources, above the existing results heading. Show the filtered result count using the current list count.
- [x] Distinguish a truly empty library from zero search/filter matches. For zero matches with active filters, show “No matching resources” and a Clear filters action; preserve the existing search-only empty state when no filters are active.
- [x] Add responsive RetroVault styling so the controls wrap on narrow screens, preserve visible focus states, and work in light and dark themes.
- [x] Run `npm.cmd run build` and `git diff --check`.

**Expected verification:** TypeScript and Vite production build exit successfully; `git diff --check` reports no whitespace errors. No test command is run.
