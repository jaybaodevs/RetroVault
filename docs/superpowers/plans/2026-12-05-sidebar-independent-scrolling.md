# RetroVault Sidebar Independent Scrolling Implementation Plan

> **For agentic workers:** Native implementation in this session; follow the approved sidebar and independent scrolling brief supplied by the user.

**Goal:** Keep branding, primary navigation, and footer visible while pinned collections and tags scroll independently in collapsible sections.

**Architecture:** Keep the existing `CategoryNav` and sidebar shell. Split its content into fixed navigation and flex-sized sidebar sections, with native scrolling confined to each list. Persist section expansion locally; preserve mounted list scroll positions and expose theme-aware overflow state without database or dependency changes.

**Tech Stack:** React, TypeScript, CSS, local storage.

**Spec:** User attachment `RetroVault — Sidebar & Independent Scrolling Upgrade` (2026-12-05).

## Global Constraints

- Preserve existing RetroVault layout, colors, typography, navigation, pin/unpin and tag actions.
- Do not introduce a pinned collection limit, database changes, or animation dependencies.
- Keep independent native scrolling, accessible expansion controls, reduced-motion support, touch behavior, and short-viewport fallback.

## Review Focus

- Short viewport or increased zoom: retain access to branding, navigation, section controls, and footer through a fallback scroll container.
- Long collection/tag labels: truncate visually while keeping full names accessible.
- Lists that grow or shrink while scrolled: preserve the scroll position and clamp naturally after removals.
- Collapsed sections: keep counts and add controls available; release their list space.
- Light/dark and reduced-motion modes: maintain contrast and avoid unwanted motion.

---

### Task 1: Sidebar sections and interaction state

**Files:** Modify `src/features/library/CategoryNav.tsx`.

- [x] Make pinned and tag regions independent, collapsible sections with accessible `aria-expanded`/`aria-controls` controls and user-scoped local-storage preferences.
- [x] Keep the section headers and add actions visible; preserve mounted scroll areas and their scroll positions through ordinary navigation and collapse/expand.
- [x] Add overflow edge state only while content is actually hidden; retain active-item visibility when navigating directly to a collection or tag.
- [x] Keep collection and tag creation, navigation, counts, and unpin behavior intact.

### Task 2: Flexible sidebar layout and row treatment

**Files:** Modify `src/styles.css` and `src/features/library/LibraryPage.tsx` only if the shell needs a structural wrapper.

- [x] Remove whole-sidebar scrolling at normal viewport heights and allocate space dynamically to two native list scrollers with usable minimums.
- [x] Keep brand, primary navigation, manage collections, and footer fixed in the sidebar flow; add a short-viewport scrolling fallback.
- [x] Add thin theme-aware scrollbars and subtle top/bottom overflow fades; preserve forced-colors behavior and reduced motion.
- [x] Compact pinned/tag rows, truncate long names with full-name titles, reveal unpin on hover/focus and keep it visible on touch.
- [x] Preserve light/dark tokens and mobile drawer behavior.

### Task 3: Verification

**Files:** Update existing sidebar tests if their expectations conflict with the new behavior.

- [x] Run `npm.cmd run build` and the sidebar-specific Vitest suite.
- [ ] Review representative 600px, 720px, and 900px viewport heights plus a mobile drawer in a browser; browser automation is not configured in this workspace.
- [x] Confirm the CSS `prefers-reduced-motion` rule disables section and indicator transitions.

The full Vitest suite reports 102 passing tests and one unrelated existing auth test failure: it still expects the removed “Forgot password?” button.
