# Quick Save Bookmarklet Implementation Plan

**Goal:** Let the user save the current browser page into RetroVault with its URL and title prefilled in the existing Save a Link form.

**Architecture:** Add a small Quick Save setup dialog that copies a bookmarklet script for the current RetroVault origin. The bookmarklet opens the app with URL/title capture parameters; the existing auth gate leaves those parameters intact, and `LibraryPage` opens `ItemForm` after login. The existing ItemForm validation and authenticated save operation remain the only way to write data.

**Tech Stack:** TypeScript, React, browser URL and Clipboard APIs, existing Supabase-backed save flow.

**Spec:** `docs/superpowers/specs/2026-12-05-quick-save-bookmarklet-design.md`

## Global Constraints

- Do not add a database migration, dependency, browser extension, or direct bookmarklet database access.
- Transfer only the current page URL and title; treat both as untrusted input.
- Keep the normal form validation, duplicate check, categorization, and owner-scoped save path.
- Keep captured data in the client-side URL fragment; preserve unrelated query parameters and URL fragments when capture data is consumed.
- Keep captured values queued through sign-in, and clear them after the user saves or cancels.
- Do not add or run tests unless requested; verify with the production build, diff check, and manual browser flow if available.

## Review Focus

- A capture opened while signed out still prepopulates the form after sign-in.
- Invalid, missing, or overly long capture values cannot bypass existing URL validation.
- Fragment cleanup does not drop unrelated query parameters or Supabase auth fragments.
- Clipboard denial leaves the bookmarklet visible/selectable so the user can copy it manually.
- Repeated saves, Save and add another, and cancel do not unexpectedly reopen the captured link.

---

### Task 1: Add bookmarklet construction and setup dialog

**Files:**
- Create: `src/features/library/quickSaveBookmarklet.ts`
- Create: `src/features/library/QuickSaveDialog.tsx`
- Modify: `src/features/library/LibraryPage.tsx`
- Modify: `src/styles.css`

**Interfaces:**
- `buildQuickSaveBookmarklet(origin: string): string` returns a one-line `javascript:` URL. It opens a new tab at `origin` with `rv_capture=1`, `rv_url`, and `rv_title` fragment parameters populated from the active page. The sender bounds the URL and title before opening the app.
- `QuickSaveDialog` accepts `onClose(): void`, displays the script in a read-only selectable field, copies it with the Clipboard API when available, and explains how to create a browser bookmark manually if clipboard access is denied.

- [x] Add the bookmarklet builder with origin-only target construction and runtime encoding of page URL and title.
- [x] Add a Quick Save setup dialog with retro-brutalist styling, accessible title/close behavior, copy feedback, and manual copy instructions.
- [x] Add a keyboard-accessible “Quick Save setup” icon control beside the global Add resource action; opening it must not change the current page.
- [x] Add responsive and dark theme styles, with no extra page navigation or schema changes.

### Task 2: Carry capture into the existing save flow

**Files:**
- Modify: `src/features/library/ItemForm.tsx`
- Modify: `src/features/library/LibraryPage.tsx`

**Interfaces:**
- Add optional `capturedUrl?: string` and `capturedTitle?: string` props to `ItemForm` for a new resource. `initialItem` continues to take precedence when editing.
- Add a small capture parser/cleanup helper in `quickSaveBookmarklet.ts` that reads only the `rv_capture=1` fragment payload and removes only `rv_capture`, `rv_url`, and `rv_title` when asked.

- [x] Parse a capture payload once from the URL fragment when `LibraryPage` mounts; initialize the form as open only when `rv_capture=1` is present.
- [x] Prefill the URL and title while leaving both editable; preserve the form's existing URL normalization, validation, duplicate detection, and save behavior.
- [x] Keep capture parameters intact across the auth gate so a signed-out user sees the prefilled form after signing in.
- [x] On successful first save or cancel, clear only the capture parameters using `history.replaceState`, preserving unrelated query parameters and Supabase auth fragment values. Clear the capture state so Save and add another does not repeat the captured page.
- [x] Run `npm.cmd run build` and `git diff --check`. Manual browser flow was unavailable in this session.
