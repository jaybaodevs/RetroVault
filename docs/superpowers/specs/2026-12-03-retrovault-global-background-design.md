# RetroVault Global Background Design

## Intent

Give RetroVault a quiet, themed environmental background across the library and authentication experience while keeping content, forms, and cards easy to read.

## Design

Use one fixed CSS background layer at the document level, behind the app. The existing app and library shells will expose that layer instead of painting an opaque surface. Authentication will use the same system; its current auth-only orbit decoration will be removed or reduced so motifs do not stack.

The light theme uses a warm paper base, faint pixel grid, pale lavender and yellow ambient glows, and a few low-opacity outline motifs. The dark theme uses charcoal-purple, a faint lavender grid, a restrained purple glow, and low-opacity motifs. The layer is static, non-interactive, hidden from assistive technology, and reduced in density on small screens. No animation is needed.

## Approaches considered

- **Global CSS layer (recommended):** one fixed pseudo-element with theme tokens and lightweight CSS/SVG texture. Covers every route without repeating markup and has minimal runtime cost.
- **Root React background component:** offers explicit markup but adds a layout element and more layering work without adding useful interaction.
- **Page-specific treatments:** rejected because they duplicate styling and make the auth and library backgrounds drift apart.

## Scope and constraints

Preserve existing typography, spacing, cards, borders, and page layouts. Keep the background behind content, avoid horizontal overflow, and verify light/dark themes, dashboard/collections/auth, contrast/readability, and reduced-motion behavior. Do not add animation or heavy image assets.
