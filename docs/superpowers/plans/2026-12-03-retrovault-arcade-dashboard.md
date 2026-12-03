# RetroVault Arcade Dashboard Implementation Plan

> **For agentic workers:** Implement the approved UI plan in focused steps. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Restyle RetroVault around the approved Arcade Dashboard layout and the user's retro neo-brutalist reference while preserving every existing library workflow.

**Architecture:** Keep the current Vite React SPA, Supabase services, item/category types, and selectors. Add a small pixel-maze artwork component, compute display-only totals from already-loaded user data, arrange the existing library into a left navigation, central list, and right utility rail, then update the shared stylesheet for the library, dialogs, and auth screens.

**Tech Stack:** TypeScript, React, CSS, existing Supabase client and services.

**Spec:** `docs/superpowers/specs/2026-12-03-retrovault-arcade-dashboard-design.md`

## Global Constraints

- Keep the user's data private and scoped to the authenticated owner; do not alter Supabase schema, policies, or services.
- Preserve existing save, edit, delete, search, category, and queue behavior.
- New categories remain user-created, reusable, and available while adding a link.
- Use actual counts from the current user's loaded library; do not add sample features or fabricated totals.
- Artwork must be original, pixel-based, small, and decorative; no third-party game assets or recognizable character copy.
- Respect visible keyboard focus, readable contrast, small screens, and reduced-motion preferences.

## Review Focus

- Category names can be long; verify navigation labels wrap or truncate without hiding the selected state.
- The library may contain no items or no custom categories; preserve useful empty states and working category creation.
- Queue categories may be renamed; the right rail must use stable purpose and current category names.
- Search and category filters can combine; summary counts stay tied to the whole library, not the current filtered view.
- Dense item titles, hosts, notes, and many category chips must remain readable without horizontal overflow.

## File Map

- Create `src/features/library/PixelMazeArt.tsx` for the reusable original pixel-maze mark.
- Add self-hosted `@fontsource/dm-mono` and `@fontsource/silkscreen` font assets for the approved type system.
- Modify `src/features/library/LibraryPage.tsx` to compose the dashboard, real summary counts, queue shortcuts, and category shortcuts from existing data.
- Modify `src/features/library/CategoryNav.tsx`, `ItemForm.tsx`, and `CategoryManager.tsx` for navigation labels and accessible input metadata.
- Modify `src/features/auth/LoginPage.tsx` and `src/main.tsx` to carry the visual world and self-hosted fonts into sign-in and recovery.
- Update `index.html` so the browser theme color matches the paper surface.
- Update `package.json` and `package-lock.json` with the two self-hosted font packages.
- Replace the current visual rules in `src/styles.css`, keeping selectors and responsive states needed by existing components.
- Keep Supabase schema, services, and policies unchanged; the only new packages are the two local fonts listed above.

## Tasks

### Task 1: Establish the pixel mark and dashboard data summaries

**Files:** Create `src/features/library/PixelMazeArt.tsx`; modify `src/features/library/LibraryPage.tsx`.

- [x] Add a crisp, accessible SVG component drawn from a small fixed pixel grid: an original arcade chomper inside a simple maze, with a prop for decorative or labeled use.
- [x] Derive active Watch Later and Read Later counts from each item's membership for the category whose stable purpose matches the queue. Derive per-category totals from the currently loaded items.
- [x] Keep the summary computation display-only; do not add queries, persisted fields, or mutations.

### Task 2: Compose the approved library shell

**Files:** Modify `src/features/library/LibraryPage.tsx`, `src/features/library/CategoryNav.tsx`.

- [x] Keep search and Add Link in the top bar, then add the heading and actual-data summary panels.
- [x] Place the existing list, queue filters, loading/error/empty states in the central workspace.
- [x] Add a right rail with clickable active queue totals and a short dynamic category shortcut list; route every shortcut through the existing category selection handler.
- [x] Preserve All Items, selected category state, new-category creation during save, edit/delete, and mobile navigation behavior.

### Task 3: Apply the visual system across screens and states

**Files:** Modify `src/styles.css`, `src/features/auth/LoginPage.tsx`, `src/features/library/ItemForm.tsx`, `src/features/library/CategoryManager.tsx`, `src/main.tsx`, `index.html`, `package.json`, `package-lock.json`.

- [x] Replace charcoal/brass styling with the approved paper/ink/yellow/pink/mint/lavender tokens, heavy outlines, offset shadows, locally bundled DM Mono body type, and sparing Silkscreen pixel headings.
- [x] Restyle item rows, category chips, queue states, add/edit dialogs, category management, loading/error/empty states, and auth/recovery screens as one coherent system.
- [x] At intermediate widths move the right rail below the list before narrowing rows; on mobile keep navigation in the existing drawer and stack all content without horizontal overflow.
- [x] Keep motion limited to meaningful occasional feedback; disable nonessential movement under `prefers-reduced-motion`.

### Task 4: Review the finished UI

**Files:** Review the modified UI source and stylesheet; capture screenshots if the local browser workflow is available.

- [x] Review the final source against the approved sketch, design spec, web design guidelines, and responsive/accessibility requirements. Browser screenshot review was unavailable because Chrome/Chromium is not installed in this environment.
- [x] Run the Impeccable changed-files detector after the last UI edit and resolve material findings. Remaining detector reports are advisory token-documentation mismatches.
- [x] Do not add or run automated tests as part of this visual task; report that limitation clearly.
