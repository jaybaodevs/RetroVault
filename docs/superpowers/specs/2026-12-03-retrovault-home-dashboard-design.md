# RetroVault Home Dashboard Design

**Status:** Approved and implemented on 2026-12-03
**Scope:** Refine the authenticated Home dashboard to more closely follow the approved arcade neo-brutalist reference. Keep the existing sidebar and all resource behavior unchanged.

## Intent

Make Home feel like a useful summary of the user's own vault at a glance, then make it easy to continue browsing recent links, queues, and collections.

## Approaches

1. **Mockup layout (chosen):** Four bold count tiles sit above a recent-resources list and a narrow shortcut rail. The left side carries the main work; the right side carries Watch Later, Read Later, and real collection shortcuts. A small pixel-maze illustration anchors the heading.
2. **Feed-first layout:** Use compact counts and give recent resources nearly the full width, moving queue and collection shortcuts below. This gives the list more room, but moves away from the user's supplied reference.

The user chose the mockup layout because it preserves the reference's clear summary-plus-list hierarchy.

## Screen structure

```text
Persistent search and Add Resource controls

Home heading and short explanation                  Pixel-maze artwork

[ Active resources ] [ Collections ] [ Tags ] [ Favorites ]

Recent resources                                    Quick access
Resource rows                                       Watch Later
                                                     Read Later
                                                    Collections
```

- Count tiles use actual account data: non-archived resources, collections, reusable tags, and active favorites.
- The recent list shows up to five non-archived resources, newest saved first, with title, host, notes when present, collection/tag chips, and the existing row actions.
- Quick access contains the user's Watch Later and Read Later queues and up to six user-created collections, each with real counts and navigation to its existing view.
- Keep the current warm paper, black ink, yellow/pink/mint/lavender fills, pixel display type for short headings, and DM Mono for useful content.
- Add compact line icons to count tiles to make their meaning scannable. Use original inline SVGs consistent with the existing icon style.
- Keep the pixel art decorative, small, still, and hidden from assistive technology.
- At tablet widths, stack the shortcut rail beneath recent resources. At mobile widths, keep the two-by-two count grid and stack the rail below the list.

## Goals

- Match the hierarchy and tactile visual language of the supplied dashboard reference.
- Keep Home compact and scannable, with real resources and actions rather than placeholder content.
- Preserve existing navigation, add/edit/favorite/archive behavior, search behavior, queue completion, responsiveness, keyboard focus, and reduced-motion support.

## Non-goals and constraints

- Do not change the sidebar, All Resources, categories, tags, favorites, archive, authentication, or database schema.
- Do not add sample counts, external quick links, placeholder resources, thumbnails fetched from URLs, or new data workflows.
- Do not add new shortcuts or filters beyond the already approved queue and collection links.
- Keep implementation within the existing TypeScript, React, and CSS stack.

## Builder calls

- Keep the main Home heading informative, using “Your library at a glance” rather than a time-based greeting because the product has no saved name or greeting preference.
- Keep the existing list row actions visible and accessible; any visual tightening must retain their keyboard labels and 44px touch targets.
