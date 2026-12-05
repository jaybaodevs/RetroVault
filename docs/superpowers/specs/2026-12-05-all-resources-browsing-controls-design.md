# All Resources Browsing Controls

## Intent

Make a growing RetroVault library easier to browse by letting the user sort and narrow the All Resources list without changing how global search or the other library pages work.

## Goals

- Add controls on All Resources for sorting by newest, oldest, title A–Z, and title Z–A.
- Filter by one main collection, one tag, and favorites; active filters combine with the existing search.
- Include an obvious way to clear the selected filters and show the number of matching resources.
- Keep the controls compact, accessible, responsive, and consistent with RetroVault’s existing visual style.
- Keep the behavior per-page and client-side; do not add a database migration or affect other pages.

## Non-goals

- Saved searches or persistent filter presets.
- Multi-select collection or tag filters.
- Filtering archived resources from All Resources; Archive remains its own page.
- Changing the global search behavior or sorting on Home, Favorites, Archive, collection, tag, or queue pages.

## Approaches considered

1. **Compact toolbar on All Resources (recommended):** a sort selector, collection selector, tag selector, Favorites toggle, and a Clear filters action. It uses existing library data and fits directly above the list.
2. **Expanded filter panel:** offers room for more criteria but adds another panel to open, close, and manage on a page intended for quick browsing.
3. **Saved views:** lets the user preserve combinations for repeat use, but requires persistence and management UI before the basic filters are proven useful.

The compact toolbar best matches the requested quality-of-life improvement and can be introduced without changing the data model.

## Behavior and layout

On All Resources, place the controls below the page heading and above the resource list:

```text
Sort: Newest     Collection: All collections     Tag: All tags     [ ] Favorites only     Clear
Showing 12 resources
```

- Default sort is newest first.
- Collection options include all collections, each collection, and No collection.
- Tag options include all tags and each tag.
- Search, collection, tag, and Favorites filters combine; a resource must match every selected criterion.
- The displayed result count reflects search and filters.
- When there are no matching results, show a filtered-empty message with a clear-filters action. Keep the existing empty-library state when the library itself has no active resources.
- On narrow screens, controls wrap or stack without horizontal overflow.

## Constraints and implementation calls

- Use the existing TypeScript, React, and client-side resource data.
- Keep archived resources out of All Resources as today.
- Do not persist filter settings initially; each visit starts at newest-first with no filters.
- Preserve the existing RetroVault colors, typography, borders, button states, and theme support.

## Later ideas

After this feature is complete, continue with the other two ideas the user selected: faster capture, then library backup and cleanup tools. They remain separate changes so each can be reviewed independently.
