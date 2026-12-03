# RetroVault Home Dashboard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Refine Home into the approved summary-first dashboard while keeping all existing library behavior and the sidebar unchanged.

**Architecture:** Keep the current Home data and navigation in `LibraryPage.tsx`; add Home-only presentation hooks and icon markup there. Scope visual changes in `styles.css` to the Home classes so the other resource views retain their layout.

**Tech Stack:** TypeScript, React, existing CSS and inline SVG icons.

**Spec:** `docs/superpowers/specs/2026-12-03-retrovault-home-dashboard-design.md`

## Global Constraints

- Use the existing account-derived counts and saved resources; add no sample content or external links.
- Keep the current sidebar, navigation, search, resource actions, category/tag behavior, favorites, archive, and queues unchanged.
- Use the current paper-and-ink palette, original pixel art, and existing font system.
- Preserve responsive layouts, visible keyboard focus, reduced-motion support, and 44px action targets.
- Do not add or run tests/build commands for this task.

## Review Focus

- Empty libraries still show zero counts and a clear first-save action.
- Long resource, collection, or tag labels wrap without pushing counts or row actions off-screen.
- Narrow viewports keep four metric tiles in a two-by-two grid and stack the shortcut rail below the recent list.
- The recent list remains the five most recently created active resources even if an older resource was edited or favorited.
- Tile counts and shortcut labels remain tied to real account data.

## File Map

- Modify `src/features/library/LibraryPage.tsx` for Home heading copy, metric icons, and Home-scoped layout classes. Preserve existing data selectors and handlers.
- Modify `src/styles.css` for Home-specific metric hierarchy, hero/art sizing, recent-list spacing, and distinct queue/collection rail headers.
- Update `docs/superpowers/specs/2026-12-03-retrovault-home-dashboard-design.md` to mark the approved spec and implementation status.

## Tasks

### Task 1: Refine Home heading and count tiles

**Files:** Modify `src/features/library/LibraryPage.tsx`, `src/styles.css`.

- [x] Give the Home heading the approved “Your library at a glance” label and short explanatory copy; leave other view headings unchanged.
- [x] Add original, decorative inline SVG icons for Resources, Collections, Tags, and Favorites, each paired with the existing real-data count and label.
- [x] Add Home-only classes and style the tiles with the existing four-color palette, ink borders, and hard shadows. Keep the two-by-two tile layout at mobile sizes.
- [x] Keep the pixel-maze art static, decorative, and responsive next to the Home heading.

### Task 2: Tune recent resources and shortcut rail

**Files:** Modify `src/features/library/LibraryPage.tsx`, `src/styles.css`.

- [x] Keep the recent section to five active resources ordered by `createdAt` descending and preserve existing row actions, notes, collection/tag chips, and empty state.
- [x] Keep Watch Later and Read Later in Quick Access and up to six user-created collection shortcuts in the adjacent rail, with account-derived counts and existing destinations.
- [x] Style the Quick Access header yellow and Collections header lavender; scope this to Home so other rail uses do not change.
- [x] Preserve the wide two-column dashboard, stack the rail below the list at tablet widths, and keep a single-column rail on mobile.

### Task 3: Review the focused change

**Files:** Review the two source files and the approved spec.

- [x] Inspect the focused Home markup and verify the sidebar remains unchanged by this task.
- [x] Run `git diff --check`; do not run tests or build.
- [x] Record the independent review and report the Home dashboard changes and any limitations in the final handoff.
