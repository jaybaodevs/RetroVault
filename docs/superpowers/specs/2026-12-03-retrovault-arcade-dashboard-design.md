# RetroVault Arcade Dashboard Redesign

**Status:** Approved by the user on 2026-12-03
**Scope:** Visual redesign of the existing authenticated library and its sign-in and category/item dialogs. No database or authentication behavior changes.

**Follow-up:** The user later approved functional Tags, Favorites, and Archive in [the navigation/features spec](2026-12-03-retrovault-navigation-tags-favorites-archive.md). That follow-up supersedes this spec's original exclusion of those features; the screenshot still does not authorize fabricated counts or external quick links.

## Goal

Give RetroVault the supplied retro neo-brutalist look while keeping its real job obvious: quickly save links, create reusable categories, and find saved items again. The approved layout sketch is [Arcade Dashboard](../../../.impeccable/mocks/decision/arcade-dashboard.html).

The screenshot is a visual reference, not a feature list. Do not add Favorites, Archive, external quick links, or fabricated sample metrics. Any counts shown in the app come from the signed-in user's actual library.

## Direction

- **Visual world:** Warm paper, solid black ink, hard outlines, compact offset shadows, flat saturated color blocks, and original arcade-inspired pixel art. The art can use a round, wedge-mouthed pixel creature moving through a small maze, but must be newly created and must not copy Pac-Man characters, logos, or game assets.
- **Palette:** Paper `#F8F2E7`, ink `#151515`, arcade yellow `#FFDA3E`, bubblegum pink `#F28BC9`, mint `#76E7BC`, and lavender `#B88AF2`. Color identifies categories and highlights selection; text and controls remain high-contrast.
- **Type:** A chunky pixel display face for a few headings; a highly readable monospaced or neutral sans face for item titles, notes, form labels, and controls. Do not set long item text in pixel type.
- **Signature artwork:** A compact pixel-maze illustration anchors the library heading. A smaller static mark can carry through sign-in and empty states. It remains decorative and never competes with link titles or category names.
- **Motion:** Keep the mascot still by default. Use only brief, reduced-motion-aware feedback where it clarifies an occasional save or completion action; no idle loops or moving list content.

## Library layout

At wide desktop sizes, use three clear zones:

1. **Left navigation:** A yellow RetroVault brand header sits above a paper navigation surface. Show All Items once, then a separated Categories heading with an add button, every user-created category with a colored folder marker and real item count, Manage Categories, and the private account controls at the bottom. The add button opens inline category creation. Categories remain dynamic; none are hard-coded into the layout.
2. **Main workspace:** A persistent search field and Add Link action, the selected view heading, real item count, relevant Watch Later/Read Later filters, and a broad list of saved links with title, hostname, category chips, optional notes, and item actions.
3. **Right utility rail:** Actual active Watch Later and Read Later counts and a short list of category shortcuts with real counts. Shortcuts select the same category as the left navigation. Avoid repeating the full category tree.

Use the existing shared-link model and category behavior. Keep quick category creation available inside Add Link, select a newly created category for the item being saved, and preserve active/completed queue states. Search, empty, loading, and error states receive the same visual system.

At tablet widths, move the utility rail below the item list before squeezing the main column. At mobile widths, collapse categories into the existing navigation drawer, retain search and a clear Add Link control, stack utility panels below the content, and prevent horizontal scrolling.

## Components and interaction

- Restyle the authentication card, category navigation, library header, link rows, queue filters, empty/error/loading states, Add/Edit Link dialog, and Manage Categories dialog together.
- Keep standard web controls and keyboard behavior. Preserve visible focus, labeled inputs, readable contrast, and touch-friendly targets.
- Use crisp, consistent border and shadow weights. Reserve bright color fills for navigation selection, category identity, queue state, and the primary Add Link action.
- Do not add thumbnail fetching, external services, new data fields, new item types, or category limits.

## Review checks

- Existing save, edit, delete, search, category, and queue flows remain unchanged.
- A user can find and create categories from the navigation and while adding a link.
- Wide layouts keep the item titles readable; the right rail moves below content before the list gets cramped.
- The page remains usable at 320px through wide desktop widths, with keyboard focus and reduced-motion support intact.
- Pixel art is original, legible at small sizes, and never required to understand or operate the app.
