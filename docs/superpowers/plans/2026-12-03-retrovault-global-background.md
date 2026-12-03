# RetroVault Global Background Implementation Plan

> **For agentic workers:** Execute inline with the native workflow, one task at a time.

**Goal:** Add one subtle, theme-aware background layer shared by the library, auth, and configuration screens.

**Architecture:** Mount a decorative `RetroBackground` once in `App` and keep it behind the existing route content. Use CSS gradients, a faint pixel grid, and a few sparse SVG outline motifs; theme through existing `data-theme` tokens. Make page shells transparent where needed and remove the auth-only orbit layer.

**Tech Stack:** React, TypeScript, global CSS, Vitest, Testing Library, Playwright/browser capture if available.

**Spec:** `docs/superpowers/specs/2026-12-03-retrovault-global-background-design.md`

## Global Constraints

- Preserve page layout, typography, cards, forms, borders, and spacing.
- Keep decorations static, low contrast, pointer-inert, and hidden from assistive technology.
- Reduce motif density on small screens; avoid overflow and heavy assets.
- Support light/dark themes and `prefers-reduced-motion`.

## Review Focus

- Background must render for every `App` state, including missing configuration and authentication.
- Theme changes must update background colors without leaving stale theme styles.
- Decorative SVG and layers must not create accessible noise or intercept clicks.
- Content surfaces must remain readable against both themes.
- Narrow viewports must not gain horizontal overflow or crowded motifs.

### Task 1: Add the shared background layer

**Files:**
- Create: `src/features/background/RetroBackground.tsx`
- Create: `src/features/background/RetroBackground.test.tsx`
- Modify: `src/App.tsx`, `src/App.test.tsx`

**Interfaces:** `RetroBackground` renders one `aria-hidden` decorative layer; `App` mounts it once around configured and unconfigured content.

- [x] Add a test that `App` exposes exactly one decorative background layer and that it is `aria-hidden`.
- [x] Run the App test to confirm it fails before implementation.
- [x] Add and mount `RetroBackground` and verify the test passes.

### Task 2: Style and visually verify both themes

**Files:**
- Modify: `src/styles.css`
- Modify: `src/features/auth/LoginPage.tsx`
- Delete: `src/features/auth/AuthBackground.tsx`

- [x] Replace opaque root-shell fills with transparent surfaces where needed; preserve opaque cards, sidebar, and auth window.
- [x] Add warm-paper and charcoal-purple background palettes, faint pixel grids, soft ambient glows, and sparse outline motifs.
- [x] Remove the duplicated auth orbit treatment; keep the shared layer static and responsive with reduced motif density at narrow widths.
- [x] Verify `npm.cmd test -- --run`, `npm.cmd run lint`, and `npm.cmd run build`.
- [ ] Capture/review light and dark views of Home, Collections, and authentication at desktop and narrow widths; inspect readability, click-through, overflow, and reduced-motion behavior. Browser capture was unavailable in this environment (no Playwright package; headless Chrome exited before producing a screenshot).

## Verification notes

- The background has no animation, so reduced-motion users receive the same static layer without motion.
- Desktop and narrow density are handled with a fixed viewport layer and a 640px media query that dims and hides two of the four motifs.
- Automated tests, lint, and production build are run in the handoff. A rendered visual review remains unverified because the available headless browsers did not produce screenshots.
