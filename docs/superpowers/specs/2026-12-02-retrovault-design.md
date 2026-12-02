# RetroVault Design

**Status:** Approved by the user on 2026-12-02.

## Intent

RetroVault is a private, single-user library for links and other things the user wants to keep and find again. It should make saving, browsing, and organizing useful items feel quick and uncomplicated.

## Goals

- Add a link with a title and optional notes, and assign one or more categories.
- Create a category while adding an item; it becomes available immediately and can be reused.
- Browse the whole library or a category, and search saved titles, URLs, and notes.
- Track items in Watch Later and Read Later as queues, with a way to mark an item watched/read and view completed items.
- Keep the library private to one authenticated user.
- Use TypeScript, React, and Supabase.

## Non-goals for the first version

- Browser extension, bookmarklet, or mobile share integration.
- Automatic page scraping, metadata enrichment, or thumbnail fetching.
- GitHub or AI platform integrations. GitHub repositories and AI skills are saved as links in their categories.
- Sharing, collaboration, multiple user accounts, or public profiles.
- File uploads or storing the contents of webpages, videos, repositories, or skill files.

## Anti-goals

- A complex database-like setup process before a user can save an item.
- Fixed categories that prevent the user from adding their own.
- Separate item workflows that make a recipe, repository, or skill harder to save than a normal link.
- Deleting a category should never delete the saved items that were assigned to it.

## Constraints and assumptions

- The repository is currently empty. The builder can choose the initial project structure.
- The requested stack is TypeScript, React, and Supabase. Use Vite for the React app unless repository setup reveals a reason not to.
- Supabase Auth protects the app. Public sign-up is disabled; the sole account is provisioned by the owner. Email/password sign-in and password reset are the initial auth flow.
- All persisted rows are scoped to the authenticated owner with Supabase Row Level Security. The browser uses only the Supabase anon key; the service-role key is never shipped to the client.
- Default categories are Watch Later, Read Later, GitHub Repos, and AI Skills. Users may add, rename, and delete their own categories. The two queue categories may be renamed but cannot be deleted; their stable purpose, not their display name, controls completion behavior. A custom category with the same display name does not inherit queue behavior.
- A saved item may belong to multiple categories. Completion is tracked for each item/category assignment, so a link can be completed in Read Later while remaining active in another category.
- Each user has one saved item per normalized URL. Saving a URL already in the vault reuses that item and adds the selected category; its existing title and notes remain intact.
- The app stores URLs, not remote content. Only `http` and `https` URLs are accepted.

## Approaches considered

1. **One flexible library (chosen).** A shared saved-item record can be assigned to user-created categories. It supports quick category creation, search, and one place to browse everything. This best fits the user's need to keep track of different links and make new categories easily.
2. **Separate structures for each item kind.** Watch-laters, repositories, skills, and recipes each have their own schema and workflow. This allows specialized fields, but makes new categories costly and adds friction to saving.
3. **Library plus browser extension.** Captures links directly from other sites, but adds a browser integration and a larger first release. It can be considered later if in-app capture proves inconvenient.

The user chose the flexible library. The project uses the requested TypeScript/React/Supabase stack; Vite and the detailed schema are implementation choices for the builder.

## Domain language

- **Vault:** The user's private collection of saved items.
- **Saved item:** A link, represented by its title, URL, and optional notes.
- **Category:** A user-manageable label that provides a place to browse matching items. An item may have more than one category.
- **Queue category:** Watch Later or Read Later. Each item/category assignment can be active or completed.
- **Completed:** The user has watched or read the item for that queue category. It remains in the category and can be filtered into a completed view.

## User experience

The main screen should favor quick scanning and retrieval: a left-side category list on wide screens (collapsible navigation on narrow screens), an “All Items” view, visible search, and a clear Add button. Items appear in a compact list or card layout with title, hostname, category labels, notes preview, and saved date. Watch Later and Read Later show active/completed filters and a one-action completion control.

Adding an item opens a small form with URL, optional title, optional notes, and category selection. If the title is blank, use the URL hostname as a readable fallback. Category creation is available from this form; after creation, the new category is selected on the item. The same category can then be selected for later items. Editing an item can change its details and categories.

Deleting a category removes that category assignment only. The item remains available in All Items and any other categories. Empty or uncategorized items remain searchable.

## Data and behavior outline

- `saved_items`: owner, title, URL, optional notes, created/updated timestamps.
- `categories`: owner, name, stable purpose for the two seeded queue categories, timestamps.
- `item_categories`: item/category association, owner, nullable completion timestamp. A completion timestamp is meaningful only for Watch Later and Read Later.
- Seed the four default categories when the user's first authenticated session initializes their vault. Prevent duplicate default categories on retry.
- Normalize a submitted URL and detect an existing item for the same user before inserting. Re-saving an existing URL adds the chosen category membership without overwriting its title or notes.
- Search title, URL, and notes. Category browsing and search should work together.
- Provide active and completed filters in Watch Later and Read Later. Marking complete does not remove the item. Reopening it clears completion for that category.
- Show useful empty states for a new vault, an empty category, and no search results.

## Security and privacy

- Require authentication before showing vault data.
- Apply RLS to saved items, categories, and item/category associations so reads and writes are restricted to `auth.uid()` ownership.
- Validate category ownership and item ownership in association policies; a user must not attach another owner's item or category.
- Disable public account creation. Do not log saved URLs or notes unnecessarily.

## Open to the builder

- Exact component boundaries, styling method, and whether items render as rows or compact cards, provided scanning remains quick and responsive.
- Exact Supabase migration and RLS policy structure, provided ownership is enforced for every query and mutation.
- Error handling, loading feedback, keyboard accessibility, and form validation details.
- Decide whether category colors/icons add enough browsing value to include without slowing category creation.

