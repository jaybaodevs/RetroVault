# Pinned collections in the sidebar

## Goal

Let the owner choose which categories appear as sidebar quick access. The full Collections page remains the place to browse every category and change its pinned state.

## Approaches

1. **Pin controls on collection cards — chosen.** Each card on the Collections page has a separate Pin/Unpin control. This is visible while browsing and avoids opening a management dialog.
2. **Pin controls in Manage Collections.** This keeps the cards simpler but adds a dialog step for a frequent navigation preference.

The sidebar list is filtered by the saved pin state. All category kinds are pinnable, including Watch Later and Read Later. New categories start unpinned. Creating a category from the sidebar opens the full Collections page afterward, where the new card can be pinned.

## Experience

```text
Sidebar                         Collections page
Home                            [Recipes]       [Pin]
All Resources                   [Watch Later]   [Unpin]
Collections                     [Read Later]    [Pin]
Tags                            [Design]        [Unpin]
Favorites
Archive

PINNED                          All categories remain listed here,
Recipes                          including unpinned categories.
Design
Watch Later
```

The existing Collections destination continues to open the full list. Pinned entries preserve the current alphabetical order; manual ordering is out of scope. The Tags section and its behavior stay unchanged.

## Data and access

- Add `is_pinned boolean not null default false` to `public.categories` so existing and newly created categories begin unpinned.
- Persist pin state per category row, which is already owned and protected by the existing owner-scoped row-level security policy.
- Grant authenticated users column-level update permission for `is_pinned`; do not widen access to other category fields.
- Keep pin toggles owner-scoped through the existing RLS policy. Do not add a table or change resource/category membership.

## Interaction details

- Collection card activation continues to open that category. The Pin/Unpin control is a separate, keyboard-accessible button and does not trigger card navigation.
- A successful toggle updates the sidebar and the card state. A failed save keeps the prior state and reports an error.
- Empty pinned section copy directs the user to Collections to choose quick-access categories.
- Sidebar creation opens Collections after saving, so a new unpinned category remains immediately discoverable.

## Out of scope

- Drag-and-drop ordering or pin limits.
- Changes to colors, typography, icons, or the overall sidebar layout.
- Any changes to authentication, saved items, tags, or category membership.

## Acceptance criteria

- Pinning or unpinning from a collection card persists after reload and sign-in refresh.
- Only pinned categories appear in the sidebar; the full Collections page still shows all categories.
- Queue categories can be pinned and unpinned like other categories.
- New categories start unpinned and remain discoverable after creation.
- Pinning one account's categories does not affect another account.
- Existing rename, delete, navigation, and collection filtering behavior remains intact.
