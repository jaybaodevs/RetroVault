# Pinned sidebar collections Implementation Plan

> **For agentic workers:** Use the native implementation approach in this session. Work through the tasks in order and keep their tests focused on the behavior being changed.

**Goal:** Let the owner pin any category for sidebar quick access while keeping every category available on the Collections page.

**Architecture:** Store `is_pinned` on each owner-scoped `categories` row. Add a narrow owner-protected service update, filter sidebar entries by that value, and add a separate accessible pin button to each collection card.

**Tech Stack:** TypeScript, React, Vitest, Supabase Postgres migrations.

**Spec:** `docs/superpowers/specs/2026-12-03-pinned-sidebar-collections.md`

## Global Constraints

- Existing categories, including Watch Later and Read Later, begin unpinned.
- New categories begin unpinned; the sidebar creation flow opens the full Collections page after saving.
- Pinning updates only `categories.is_pinned`; RLS continues to restrict rows to their owner.
- Preserve existing category names, colors, layout, and navigation behavior apart from the pinned-list change.

## Review Focus

- **An owner pins or unpins a category:** service tests verify the exact updated field and returned category state.
- **One account changes its pins:** updates use the existing owner RLS policy and never send a different `owner_id`.
- **A category is unpinned:** it disappears from the sidebar but remains visible in Collections.
- **A queue category is unpinned:** it remains available on Collections and can be pinned again.
- **Sidebar category creation:** after creation, the full Collections page is selected so the unpinned category stays discoverable.

---

### Task 1: Add pin state to the category data model and service

**Files:**
- Modify: `src/features/categories/categoryService.test.ts`
- Modify: `src/features/categories/categoryService.ts`
- Modify: `src/lib/database.types.ts`
- Modify: `supabase/tests/categories_rls_test.sql`
- Create via Supabase CLI: `supabase/migrations/<generated>_pin_categories.sql`

**Interfaces:**
- Add `Category.isPinned: boolean`.
- Add `setCategoryPinned(id: string, isPinned: boolean): Promise<Category>`.

- [ ] Add a failing service test proving pin/unpin updates `{ is_pinned }`, scopes by category id, and maps the returned `is_pinned` field.
- [ ] Run `npm.cmd test -- --run src/features/categories/categoryService.test.ts` and confirm it fails because the service method is missing.
- [ ] Add SQL policy assertions proving categories default to unpinned, owners can pin them, and another authenticated user cannot change that state.
- [ ] Use `supabase migration --help` to confirm the installed CLI command, then create the migration with `supabase migration new pin_categories`. Add `is_pinned boolean not null default false` and grant authenticated users update on that column only; rely on the existing owner-scoped update policy.
- [ ] Implement the mapped field and service method; keep `createCategory` explicitly unpinned.
- [ ] Run the focused service test and confirm it passes.

### Task 2: Show only pinned categories in the sidebar

**Files:**
- Modify: `src/features/library/CategoryNav.tsx`
- Create: `src/features/library/CategoryNav.test.tsx`
- Modify: `src/features/library/LibraryPage.tsx`

**Interfaces:**
- `CategoryNav` continues to receive all categories; it renders only categories where `isPinned` is true in its quick-access list.
- Empty pinned state copy: “Pin categories from Collections to keep them handy here.”

- [ ] Add a failing `CategoryNav` test that passes pinned and unpinned custom and queue categories, then asserts only pinned entries render and the empty state appears when none are pinned.
- [ ] Run the focused test and confirm the filtering assertion fails before implementation.
- [ ] Filter the sidebar list by `isPinned`, label the section “Pinned”, preserve the existing alphabetical order, and route category creation to the Collections destination after save.
- [ ] Add a failing page-level test proving pin-state changes persist through the service and update sidebar visibility without removing the category from Collections.
- [ ] Run the page-level test and confirm it fails before implementation.
- [ ] Add the page handler that calls `setCategoryPinned` and updates category state from the returned row.
- [ ] Run the focused sidebar and page tests.

### Task 3: Add pin controls to the Collections page and document migration setup

**Files:**
- Modify: `src/features/library/LibraryPage.tsx`
- Modify: `src/features/library/LibraryPage.test.tsx`
- Modify: `src/styles.css`
- Modify: `docs/setup.md`

- [ ] Add a failing UI test for separate Pin/Unpin buttons on collection cards, checking `aria-pressed`, accessible names, and that clicking the pin control does not navigate into the category.
- [ ] Run the focused test and confirm the expected control is absent.
- [ ] Keep the category-open control and pin control as separate siblings, preserving the card’s existing visual style and responsive layout.
- [ ] Add setup directions for applying only the new migration in the user’s Supabase SQL Editor; remind them not to rerun prior setup SQL.
- [x] Run focused tests, then run `npm.cmd run lint`, `npm.cmd test -- --run`, and `npm.cmd run build`.
- [x] Check the full diff and verify the migration only adds the pin field and the narrow update grant.
