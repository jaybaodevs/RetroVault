# RetroVault Navigation, Tags, Favorites, and Archive

**Status:** Approved by the user on 2026-12-03
**Scope:** Add distinct Home and All Resources views, reusable tags, per-item favorites, and reversible archive state. Preserve the existing categories, queues, account privacy, and visual direction.

## Product behavior

- **Home** is a summary dashboard: actual counts for active resources, collections, tags, and active favorites; recent active links; and shortcuts to Watch Later, Read Later, and collections.
- **All Resources** lists every non-archived saved link, regardless of category. It supports search and filtering by category or tag.
- **Collections** remains the existing user-owned category system. Watch Later and Read Later remain categories with their existing per-category completion behavior.
- **Tags** are user-owned, reusable descriptive labels separate from categories. A link can have multiple tags. Users can create a tag in the sidebar or while saving/editing a link, and select a tag to filter resources.
- **Favorites** is a per-link toggle independent of categories and tags. The Favorites view lists favorited, non-archived links. Archiving does not clear favorite state.
- **Archive** is reversible. Archiving removes a link from Home, All Resources, Favorites, category lists, tag lists, and active queues. Archive lists it with a restore action. Restore returns the link to its prior categories, tags, favorite state, and queue completion state.
- Search matches title, URL, notes, category names, and tag names within the current view.
- Counts come from the signed-in user's actual rows. Never show illustrative metrics.

## Data and privacy

- Add nullable `archived_at` and non-null `is_favorite default false` to `saved_items`.
- Add owner-scoped `tags` and `item_tags` tables. Tag names are case-insensitively unique per owner; a saved link can have many tags.
- Add indexes for owner/tag and owner/item lookups, RLS policies for every new table, and only the grants needed by the authenticated UI.
- Composite foreign keys bind tag associations to both the owning user and the saved item/tag.
- Use a versioned migration that can be safely re-run from the Supabase SQL editor. Do not run it against the hosted project as part of this task; the user applies it after reviewing the migration.

## Interface

- The sidebar has Home, All Resources, Collections, Tags, Favorites, and Archive destinations. Dynamic category and tag names remain user data, not hard-coded nav rows.
- Home shows the approved overview layout. All Resources is a separate full active-link list.
- Saved-link rows expose favorite and archive/restore actions with accessible labels and visible focus.
- The link form supports choosing existing categories and tags and creating either while saving.
- Empty, loading, error, and no-results states cover each view.
- Keep the current desktop/mobile sidebar behavior, pixel-maze branding, responsive layout, and reduced-motion support.

## Acceptance checks

- Home and All Resources are distinct views; All Resources excludes archived links.
- A link can be favorited, un-favorited, archived, and restored without changing its categories, tags, notes, or queue completion.
- Tags are reusable and independent from categories; clicking a tag filters to links bearing it.
- Archived links are omitted from active views, search results in active views, and Home counts; Archive can restore them.
- RLS and composite ownership keys prevent one account from reading or associating another account's tags.
- The existing sign-in, category, search, save/edit/delete, and queue completion flows continue to work.
