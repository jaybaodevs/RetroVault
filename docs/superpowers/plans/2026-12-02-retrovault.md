# RetroVault Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a private single-user library for saving links, organizing them in editable categories, and tracking Watch Later and Read Later completion.

**Architecture:** A Vite React TypeScript SPA uses Supabase Auth and Postgres. A small typed data layer owns authentication, URL normalization, category initialization, saved item operations, and per-category completion. RLS enforces ownership in the database; UI components call the data layer rather than querying Supabase directly.

**Tech Stack:** TypeScript, React, Vite, Supabase Auth/Postgres, `@supabase/supabase-js`, Vitest, React Testing Library, CSS Modules or plain CSS.

**Spec:** `docs/superpowers/specs/2026-12-02-retrovault-design.md`

## Global Constraints

- “The repository is currently empty. The builder can choose the initial project structure.”
- “The requested stack is TypeScript, React, and Supabase. Use Vite for the React app unless repository setup reveals a reason not to.”
- “Supabase Auth protects the app. Public sign-up is disabled; the sole account is provisioned by the owner. Email/password sign-in and password reset are the initial auth flow.”
- “All persisted rows are scoped to the authenticated owner with Supabase Row Level Security. The browser uses only the Supabase anon key; the service-role key is never shipped to the client.”
- “Default categories are Watch Later, Read Later, GitHub Repos, and AI Skills. Users may add, rename, and delete their own categories. The two queue categories may be renamed but cannot be deleted; their stable purpose, not their display name, controls completion behavior. A custom category with the same display name does not inherit queue behavior.”
- “A saved item may belong to multiple categories. Completion is tracked for each item/category assignment, so a link can be completed in Read Later while remaining active in another category.”
- “Each user has one saved item per normalized URL. Saving a URL already in the vault reuses that item and adds the selected category; its existing title and notes remain intact.”
- “The app stores URLs, not remote content. Only `http` and `https` URLs are accepted.”

## Review Focus

- URL inputs with missing schemes, unsupported schemes, whitespace, or malformed hosts must be rejected without creating a saved item. Pin with `normalizeUrl` unit tests in Task 4 and form tests in Task 5.
- Saving a normalized URL twice must preserve the original title/notes and add only the selected category association. Pin with service tests in Task 4 and an add-form integration test in Task 5.
- An authenticated user must not read or mutate another user's items, categories, or associations. Pin with SQL/RLS integration checks in Task 2.
- A link can be complete in Read Later and active in Watch Later; queue completion must not leak to standard categories. Pin with association and queue UI tests in Tasks 4 and 6.
- Deleting a custom category must keep its items discoverable in All Items, including when the deleted category was an item's last category. Pin with category-service tests in Task 3 and a browse test in Task 6.

---

## File Map

- `package.json`, `vite.config.ts`, `tsconfig*.json`, `index.html`, `eslint.config.js`, `supabase/config.toml`: app scripts, compiler, test setup, Vite entry point, lint config, and local Supabase settings.
- `.env.example`: the two browser-safe Supabase settings; real values stay in ignored `.env.local`.
- `src/main.tsx`, `src/App.tsx`: React bootstrap and signed-in/signed-out app shell.
- `src/lib/supabase.ts`: typed Supabase client configured only from public URL and anon key.
- `src/lib/database.types.ts`: generated or maintained Supabase row and enum types.
- `src/features/auth/AuthProvider.tsx`, `authContext.ts`, `useAuth.ts`, `LoginPage.tsx`: session state, auth context, email/password sign-in, reset/update-password flow, and sign-out.
- `src/features/categories/categoryService.ts`: category list/create/rename/delete, default initialization, queue-purpose checks.
- `src/features/items/itemService.ts`, `url.ts`: saved-item and item/category operations, URL normalization, duplicate reuse.
- `src/features/library/LibraryPage.tsx`, `CategoryNav.tsx`, `CategoryManager.tsx`, `ItemList.tsx`, `ItemForm.tsx`: search/browse shell, category navigation and management, item display and create/edit form.
- `src/features/library/CompletionControl.tsx`: active/completed control for queue memberships.
- `src/styles.css`: responsive layout, accessible contrast, and component styling.
- `supabase/migrations/202612030001_create_vault.sql`: tables, constraints, default-category initializer, indexes, RLS policies, and grants. This timestamp was written manually because Windows Application Control blocks the installed Supabase CLI binary in this environment.
- `docs/setup.md`: create the Supabase project, apply migration, provision the single account, and run the app locally.
- `src/**/*.test.ts(x)`: focused tests for data rules and user flows.

## Task 1: Bootstrap the React TypeScript app

**Files:** Create the files in the File Map for project configuration, `src/main.tsx`, `src/App.tsx`, `src/styles.css`, `.env.example`, and `.gitignore`.

**Interfaces:**
- Produces: `npm run dev`, `npm run build`, `npm run test`, and `npm run lint` scripts; strict TypeScript; a Vite-served React entry point; `.env.example` with `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.

- [ ] **Step 1: Scaffold Vite React TypeScript files, initialize `supabase/config.toml`, and install runtime/dev dependencies** (`react`, `react-dom`, `@supabase/supabase-js`, `vite`, `typescript`, `vitest`, `@testing-library/react`, `@testing-library/jest-dom`, `jsdom`, `eslint`, and React ESLint plugins). Use the Supabase CLI for local migrations and pgTAP checks.
- [ ] **Step 2: Configure strict TypeScript, Vitest/jsdom, ESLint, and the four npm scripts.** Keep `.env.local`, `node_modules`, and build output ignored.
- [ ] **Step 3: Render the app shell with a placeholder signed-out state.** Add `src/main.test.tsx` asserting the app mounts and the RetroVault heading is present.
- [ ] **Step 4: Run `npm run test -- --run` and `npm run build`.** Expected: the smoke test passes and Vite emits the production bundle.
- [ ] **Step 5: Commit** with message `chore: scaffold RetroVault app`.

## Task 2: Create Supabase schema and ownership policies

**Files:** Create `supabase/migrations/202612030001_create_vault.sql`, `src/lib/database.types.ts`, and separate pgTAP files `supabase/tests/categories_rls_test.sql`, `supabase/tests/saved_items_rls_test.sql`, and `supabase/tests/item_categories_rls_test.sql`.

**Interfaces:**
- Produces tables `categories`, `saved_items`, and `item_categories`, each with `owner_id uuid not null references auth.users(id)`. `item_categories` has `(saved_item_id, category_id)` as its primary key and its own `owner_id`.
- `categories.purpose` is nullable; allowed stable values are `watch_later`, `read_later`, `github_repos`, and `ai_skills`. Add a unique partial index on `(owner_id, purpose)` when purpose is not null and a case-insensitive unique index on `(owner_id, lower(name))`.
- `saved_items.url_normalized` is unique per owner. `item_categories.completed_at` is nullable and only meaningful when its category purpose is `watch_later` or `read_later`.
- Produces an idempotent `ensure_default_categories()` RPC that inserts the four defaults for `auth.uid()` and returns their rows.

- [ ] **Step 1: Write policy checks** proving anonymous access is denied, owner access works, and a second authenticated user cannot read or mutate another user's records or create cross-owner associations.
- [ ] **Step 2: Start local Supabase and run `supabase test db`** to confirm the policy checks fail before the migration exists.
- [ ] **Step 3: Add the migration.** Define foreign keys with cascade behavior for associations, URL/category constraints, indexes, grants, and RLS policies. Association policies must verify ownership of both referenced rows. Permit users to rename queue categories but deny deletion of categories whose purpose is `watch_later` or `read_later`.
- [ ] **Step 4: Implement `ensure_default_categories()`** as an authenticated, idempotent operation; repeated calls must not add duplicates, and it must not accept an arbitrary owner id.
- [ ] **Step 5: Run `supabase db reset` followed by `supabase test db`** and verify all assertions pass, including cross-owner association rejection.
- [ ] **Step 6: Commit** with message `feat: add private vault schema and RLS`.

## Task 3: Add Supabase client, authentication, and category service

**Files:** Create `src/lib/supabase.ts`, `src/features/auth/AuthProvider.tsx`, `src/features/auth/authContext.ts`, `src/features/auth/useAuth.ts`, `src/features/auth/LoginPage.tsx`, `src/features/categories/categoryService.ts`, and their tests. Modify `src/App.tsx`.

**Interfaces:**
- `useAuth()` exposes `{ session: Session | null, loading: boolean, recoveryMode: boolean, signIn(email: string, password: string): Promise<void>, resetPassword(email: string): Promise<void>, updatePassword(password: string): Promise<void>, signOut(): Promise<void> }`.
- `categoryService` exports `ensureDefaultCategories(): Promise<Category[]>`, `listCategories(): Promise<Category[]>`, `createCategory(name: string): Promise<Category>`, `renameCategory(id: string, name: string): Promise<Category>`, and `deleteCategory(id: string): Promise<void>`.
- `Category` has `{ id: string; ownerId: string; name: string; purpose: CategoryPurpose | null; createdAt: string }`.

- [ ] **Step 1: Write auth tests** for loading a session, successful/failed sign-in, password-reset request, and sign-out.
- [ ] **Step 2: Run the focused auth tests** and confirm they fail before provider implementation.
- [ ] **Step 3: Implement the typed Supabase client and `AuthProvider`.** Fail closed with a clear configuration message when either env value is missing. Do not expose a sign-up action.
- [ ] **Step 4: Implement the email/password login and reset form** with labeled inputs, inline errors, loading state, and sign-out control.
- [ ] **Step 5: Write category service tests** for default initialization, case-insensitive duplicate names, name trimming, rename behavior, protected queue-category deletion, and custom-category deletion.
- [ ] **Step 6: Implement the category service** using the RPC and authenticated Supabase client. Map database snake_case rows to the declared TypeScript type.
- [ ] **Step 7: Run auth and category tests plus `npm run build`.** Expected: all focused tests pass and app builds.
- [ ] **Step 8: Commit** with message `feat: add single-user auth and categories`.

## Task 4: Implement URL normalization and saved-item operations

**Files:** Create `src/features/items/url.ts`, `src/features/items/itemService.ts`, and `src/features/items/itemService.test.ts`.

**Interfaces:**
- `normalizeUrl(input: string): string` trims surrounding whitespace, parses with `URL`, accepts only `http:` and `https:`, requires a hostname, lowercases the hostname, removes default ports, and returns the serialized URL. Preserve query parameters and fragments.
- `SavedItem` has `{ id: string; ownerId: string; title: string; url: string; notes: string | null; createdAt: string; updatedAt: string }`.
- `itemService` exports `listItems(): Promise<SavedItemWithCategories[]>`, `saveItem(input: SaveItemInput): Promise<SavedItemWithCategories>`, `updateItem(id: string, input: UpdateItemInput): Promise<SavedItemWithCategories>`, and `deleteItem(id: string): Promise<void>`.
- `SaveItemInput` has `{ url: string; title?: string; notes?: string; categoryIds: string[] }`. Blank title falls back to the normalized URL hostname. `SavedItemWithCategories` includes category memberships and their nullable `completedAt` values.
- `UpdateItemInput` has `{ url: string; title: string; notes: string | null; categoryIds: string[] }`. If an edit changes an item's URL to one already owned by another saved item, reject the edit with a duplicate-URL error; do not merge two existing records implicitly.

- [x] **Step 1: Write `normalizeUrl` tests** for whitespace, host case, default ports, preserved query/fragment, missing schemes, malformed URLs, and rejected non-http schemes.
- [x] **Step 2: Run the URL tests** and confirm they fail before implementation.
- [x] **Step 3: Implement `normalizeUrl`** with the native `URL` API and the exact normalization rules above.
- [x] **Step 4: Write service tests** for create/list/update/delete, blank-title fallback, owner-scoped category assignment, and duplicate normalized URLs preserving original title/notes while adding the selected category.
- [x] **Step 5: Implement item operations.** On create-time duplicate URL conflict, fetch the existing owner's item and upsert requested category memberships; do not overwrite its title or notes or clear existing completion timestamps. On update-time conflict with another item, return a typed duplicate-URL error. Let the database enforce RLS and uniqueness.
- [x] **Step 6: Run the focused item and URL tests.** Expected: all assertions pass, including that a URL with a meaningful fragment remains distinct when the fragment differs.
- [x] **Step 7: Commit** with message `feat: add saved link service`.

## Task 5: Build category navigation and add/edit flows

**Files:** Create `src/features/library/LibraryPage.tsx`, `CategoryNav.tsx`, `CategoryManager.tsx`, `ItemForm.tsx`, `ItemForm.test.tsx`; modify `src/App.tsx` and `src/styles.css`.

**Interfaces:**
- `LibraryPage` consumes `categoryService` and `itemService`, initializes defaults once per authenticated user, and owns selected category, search query, item form, and loading/error states.
- `ItemForm` accepts `{ categories: Category[]; initialItem?: SavedItemWithCategories; onSave(input: SaveItemInput | UpdateItemInput): Promise<void>; onCreateCategory(name: string): Promise<Category>; onCancel(): void }`.
- `CategoryManager` accepts `{ categories: Category[]; onRename(id: string, name: string): Promise<void>; onDelete(id: string): Promise<void> }`; it does not render delete controls for categories with `watch_later` or `read_later` purpose.

- [ ] **Step 1: Write form tests** for valid URL submission, hostname title fallback, category selection, inline category creation and immediate selection, invalid URL errors, and duplicate URL reuse without title/note overwrite.
- [ ] **Step 2: Run the form tests** and confirm they fail before implementing the form.
- [ ] **Step 3: Implement category navigation and `CategoryManager`** with All Items and the four defaults plus user categories. Support create, rename, and delete for user categories, with confirmation before deletion. On wide viewports use a side navigation; on narrow viewports use a collapsible category menu.
- [ ] **Step 4: Implement add/edit form** with URL, optional title, optional notes, multi-category selection, and create-category-in-place. The new category is selected immediately.
- [ ] **Step 5: Wire category creation, rename, deletion and item save/update to their services.** Delete a category without deleting its items; refresh All Items and category memberships after mutation.
- [ ] **Step 6: Run form and library-shell tests plus `npm run build`.** Expected: all tests pass and the signed-in shell renders.
- [ ] **Step 7: Commit** with message `feat: add category navigation and item capture`.

## Task 6: Build browsing, search, and completion views

**Files:** Create `src/features/library/ItemList.tsx`, `CompletionControl.tsx`, `librarySelectors.ts`, and tests; modify `LibraryPage.tsx` and `src/styles.css`.

**Interfaces:**
- `filterItems(items: SavedItemWithCategories[], categoryId: string | null, query: string): SavedItemWithCategories[]` filters by selected category and case-insensitive title, URL, or notes match.
- `CompletionControl` accepts `{ completedAt: string | null; onToggle(): Promise<void> }` and renders only for Watch Later/Read Later memberships.
- Queue views expose `active` and `completed` filters; completion is stored per membership and remains visible in the completed filter.

- [ ] **Step 1: Write selector tests** for category filtering, combined search, case-insensitive matching, and empty queries.
- [ ] **Step 2: Run selector tests** and confirm they fail before implementation.
- [ ] **Step 3: Implement `filterItems`** and render results as compact responsive rows/cards with title, hostname, category labels, notes preview, and saved date.
- [ ] **Step 4: Write completion tests** proving a membership can be completed/reopened independently and that completion controls appear only in queue categories.
- [ ] **Step 5: Implement active/completed queue filters** and the one-action mark watched/read control. Reopening clears only that membership's completion timestamp.
- [ ] **Step 6: Add edit/delete actions and empty states** for new vault, empty category, and no search results. Ensure deletion of the final category keeps an item visible in All Items.
- [ ] **Step 7: Run library tests and `npm run build`.** Expected: all behavior tests pass and the responsive list compiles.
- [ ] **Step 8: Commit** with message `feat: add search and queue tracking`.

## Task 7: Complete privacy setup and user-facing setup guide

**Files:** Create `docs/setup.md`; update `.env.example`, migration, app error states, and `src/styles.css` as needed.

- [ ] **Step 1: Document setup** for creating a Supabase project, applying the SQL migration, creating the sole email/password account, configuring redirect URLs for password reset, copying URL/anon key into `.env.local`, and running `npm install` / `npm run dev`.
- [ ] **Step 2: Add explicit signed-out, expired-session, network-error, and missing-configuration states.** No vault content should render before authentication resolves.
- [ ] **Step 3: Review all browser imports and environment usage** to verify no service-role key, secret, or unauthenticated table query ships to the client.
- [ ] **Step 4: Run `npm run test -- --run`, `npm run lint`, and `npm run build`.** Expected: all checks pass with no type or lint errors.
- [ ] **Step 5: Perform a manual two-user RLS smoke check** using two provisioned test accounts, confirming each sees only its own data; then repeat with the intended single account for category creation, duplicate URL handling, completion, rename, and deletion behavior.
- [ ] **Step 6: Commit** with message `docs: add private vault setup guide`.

