# Quick Save Bookmarklet

## Intent

Give the user a fast way to save the page they are currently viewing to their private RetroVault library, without copying its URL and title by hand.

## Goals

- Provide a “Save to RetroVault” browser bookmarklet that opens the deployed RetroVault site with the current page URL and title prefilled in the existing Save a Link modal.
- Keep the existing save flow: the user can edit the captured details, choose a collection and tags, then save through the authenticated app.
- Preserve the capture details if the user needs to sign in first.
- Provide clear setup instructions and a way to add/copy the bookmarklet from RetroVault.
- Keep captured page data in the browser URL only until the user saves or cancels; do not add a new database table or browser extension.

## Non-goals

- Saving a resource without the user reviewing and submitting the existing form.
- A browser extension, background service, or direct database access from the bookmarklet.
- Capturing page content, selected text, images, or metadata beyond the current URL and document title.

## Approaches considered

1. **Open RetroVault with a prefilled form (recommended):** The bookmarklet opens a new tab to the current RetroVault origin and passes the page URL and title in a namespaced URL fragment. The browser does not send the fragment in the initial HTTP request. The app opens its existing editor after authentication. This reuses the current validated, user-scoped save path and requires no extension permissions.
2. **Copy, then paste manually:** The bookmarklet copies the current URL and the user opens RetroVault and pastes it. This avoids app deep-link handling but adds a step and does not reliably transfer the page title.

Proceed with approach 1 unless the user requests a different flow.

## Behavior

- A Quick Save section in the app explains how to add “Save to RetroVault” to the browser bookmarks bar and exposes the bookmarklet URL or draggable bookmark link.
- Activating it on another page opens RetroVault in a new tab with URL and page title encoded as `rv_capture`, `rv_url`, and `rv_title` fragment parameters.
- If the user is signed out, the existing sign-in page appears first; after sign-in, the app opens the prefilled Save a Link modal.
- The normal form validation, duplicate detection, collection/tag selection, and Supabase save operation remain authoritative.
- Saving or canceling consumes and removes only the capture fragment parameters while preserving unrelated query parameters and fragments, including Supabase auth values.
- The bookmarklet bounds the captured URL and title before opening RetroVault. Oversized URLs are left blank with a message in the form; titles are clipped to the existing 240-character title limit.
- Invalid or unsupported captured URLs follow the existing form validation and are never saved automatically.

## Constraints and implementation calls

- Use the existing TypeScript, React, and Supabase client architecture; no database migration or new package is needed.
- Never put a Supabase key or token in bookmarklet code or capture parameters.
- Only URL and title are transferred. Treat both as untrusted input and pass them through the existing form validation.
- Keep the captured source URL in the fragment so its query and fragment values are not sent to the RetroVault hosting endpoint before the user saves it.
- The bookmarklet uses `window.location.origin` from the user's current RetroVault session page so it follows the deployed project domain.
- Keep the RetroVault retro-brutalist interface and responsive layout.

## Approval state

This is the proposed design for feature 2 of the approved quality-of-life roadmap. Implementation starts after the user approves this document.
