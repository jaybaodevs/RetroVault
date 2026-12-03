# RetroVault Authentication Experience Implementation Plan

> **For agentic workers:** Use the native implementation approach already chosen in this session. Work task by task using the approved spec and TDD.

**Goal:** Replace the plain login screen with a responsive, stateful retro vault experience while preserving secure Supabase auth and shared theme behavior.

**Architecture:** Add a small shared theme provider and a global RetroAlert provider based on native `<dialog>`. Keep Supabase auth/session ownership in `AuthProvider`; build the authentication window, vault art, and form as focused UI components that consume those existing APIs.

**Tech Stack:** TypeScript, React, CSS, Supabase JS, Vitest, Testing Library. No new runtime dependencies.

**Spec:** `docs/superpowers/specs/2026-12-03-retrovault-authentication-experience.md`

## Global Constraints

- Supabase remains the source of truth for authentication and sessions; route protection remains immediate when the session disappears.
- Persist only the theme preference. Never persist passwords, auth tokens, or recovery tokens.
- Keep invalid-credential copy generic and inline; do not add registration, social auth, schema changes, or a second auth state system.
- Do not display success until its operation succeeds; never treat animation completion as authentication.
- Respect reduced motion; no animation may block form or dialog interaction.
- Use Silkscreen and Space Mono with the existing arcade palette; add no font family or runtime dependency.
- Scope RetroAlert to auth and sign-out flows; do not migrate unrelated library dialogs.

## Review Focus

- **Missing or invalid stored theme:** the app falls back to light without a crash or a visible wrong-theme flash. Task 1 tests malformed storage and saved dark mode.
- **Rapid or duplicate auth events:** `SIGNED_OUT` after token refresh does not produce duplicate or false expiration alerts. Task 3 tests `TOKEN_REFRESHED`, unexpected `SIGNED_OUT`, and repeat events.
- **Sign-out confirmation while auth changes:** cancellation leaves the session intact; confirmed sign-out hides private content immediately and only then reports success. Task 6 tests cancel, success, and failure.
- **Browser online but auth request fails:** show connection guidance without classifying the failure as bad credentials or resubmitting. Task 3/5 tests request failure and preserved email.
- **Auth dialog on narrow/reduced-motion screens:** controls remain reachable at 320px and motion preferences do not hide content. Task 7 covers responsive/accessibility checks.

---

### Task 1: Add shared persisted light/dark theme

**Files:**
- Create: `src/features/theme/ThemeProvider.tsx`
- Create: `src/features/theme/ThemeProvider.test.tsx`
- Modify: `src/main.tsx`
- Modify: `index.html`
- Modify: `src/styles.css`

**Interfaces:**
- Produce `Theme = 'light' | 'dark'` and `useTheme(): { theme: Theme; setTheme(theme: Theme): void; toggleTheme(): void }`.
- Store the preference under `retrovault-theme`; invalid/missing storage defaults to `light`.

- [x] Test missing, invalid, and saved-dark values, plus toggle persistence.
- [x] Run `npm.cmd test -- --run src/features/theme/ThemeProvider.test.tsx`; expect the missing provider/import to fail.
- [x] Add provider and an early theme bootstrap in `index.html`; set `data-theme` on the document root and wrap the app once in `main.tsx`.
- [x] Add light and dark semantic tokens; map existing dashboard and auth surfaces, borders, muted text, focus, and shadows to those tokens without changing the light palette.
- [x] Re-run the focused test and `npm.cmd run build`; expect all theme cases and TypeScript to pass.

### Task 2: Build the reusable RetroAlert dialog

**Files:**
- Create: `src/features/retro-alert/RetroAlertProvider.tsx`
- Create: `src/features/retro-alert/RetroAlertProvider.test.tsx`
- Modify: `src/main.tsx`
- Modify: `src/styles.css`

**Interfaces:**
- `RetroAlertVariant = 'success' | 'error' | 'warning' | 'info'`.
- `RetroAlertOptions = { id: string; variant: RetroAlertVariant; title: string; message: string; actionLabel?: string; autoDismissMs?: number }`.
- `useRetroAlert(): { notify(options: RetroAlertOptions): void; confirm(options: RetroAlertOptions & { confirmLabel: string; cancelLabel: string }): Promise<boolean> }`.
- Duplicate active/queued `id`s are ignored. Confirm resolves `false` on cancel, Escape, or backdrop; it resolves `true` only on confirm.

- [x] Test notification rendering/announcement, duplicate suppression, confirm/cancel results, Escape cancellation, timer cleanup, and focus return.
- [x] Run the focused RetroAlert test; expect missing provider/hook behavior to fail.
- [x] Implement the global provider using native `<dialog>` modal behavior, explicit variant actions, a deduplicated queue, and cleanup for dismissal timers.
- [x] Add theme-aware title bar, status art, reduced-motion behavior, and visible keyboard focus.
- [x] Re-run the focused test and lint; expect all dialog behavior to pass without installing a component library.

### Task 3: Model connection and session-loss states

**Files:**
- Modify: `src/features/auth/AuthProvider.tsx`
- Modify: `src/features/auth/AuthProvider.test.tsx`
- Modify: `src/features/auth/authContext.ts`
- Create: `src/features/auth/authErrors.ts`
- Create: `src/features/auth/authErrors.test.ts`

**Interfaces:**
- Extend `useAuth()` with `isOnline: boolean` derived from browser online/offline events.
- Add `getAuthFailureKind(error: unknown, isOnline: boolean): 'credentials' | 'connection' | 'service'` for sanitized user-facing handling.
- Keep current `session`, `loading`, `recoveryMode`, `authMessage`, and auth method signatures.

- [x] Test `TOKEN_REFRESHED` does not signal expiration; one unexpected `SIGNED_OUT` after a session signals once; intentional sign-out does not signal expiration.
- [x] Test online/offline event updates and error classification when `navigator.onLine` is true but the request fails.
- [x] Run focused auth provider/error tests and confirm the new cases fail for absent behavior.
- [x] Implement stable listener cleanup, deduplicated expiration notification, and sanitized error classification without logging credentials or raw error details.
- [x] Re-run focused tests; expect event, connection, and classification cases to pass.

### Task 4: Create the auth window, background, status, and vault art

**Files:**
- Create: `src/features/auth/AuthWindow.tsx`
- Create: `src/features/auth/AuthBackground.tsx`
- Create: `src/features/auth/VaultIllustration.tsx`
- Create: `src/features/auth/AuthStatus.tsx`
- Create: `src/features/auth/AuthVisuals.test.tsx`
- Modify: `src/features/auth/LoginPage.tsx`
- Modify: `src/styles.css`

**Interfaces:**
- `VaultIllustration` accepts `state: 'idle' | 'email-focus' | 'password-focus' | 'authenticating' | 'invalid' | 'success' | 'offline' | 'recovery' | 'locked'`.
- `AuthStatus` accepts `status: 'ready' | 'authenticating' | 'success' | 'invalid' | 'offline' | 'session-expired' | 'locked' | 'recovery'` and renders accurate visible text; the illustration is `aria-hidden`.
- `AuthWindow` provides the OS title bar, `RETROVAULT.EXE` label, theme toggle, content slot, and footer.

- [x] Test theme toggle name/state, status text, decorative graphics hidden from assistive tech, and auth-window heading semantics.
- [x] Run the focused visual-component test and confirm those elements are absent.
- [x] Implement the window and low-contrast SVG/CSS pixel backdrop; use existing palette/type and the shared theme provider.
- [x] Add vault SVG state changes driven only by the `state` prop; use CSS transform/opacity motion and a gentler reduced-motion state.
- [x] Re-run focused tests; expect component state and accessibility assertions to pass.

### Task 5: Add accessible auth form interactions

**Files:**
- Modify: `src/features/auth/LoginPage.tsx`
- Modify: `src/features/auth/LoginPage.test.tsx`
- Modify: `src/styles.css`

**Interfaces:**
- Keep the existing `LoginPage` and `useAuth` contract; local state covers fields, focused input, submit pending, password visibility, and form messages.
- Password visibility labels alternate between `Show password` and `Hide password`; recovery inputs use `new-password` autocomplete.

- [x] Test password show/hide without losing value, Caps Lock hint on/off/blur, pending duplicate-submit prevention, native empty/invalid-email validation, keyboard submission, generic invalid-credential copy, connection failure preserving email, and recovery-form reuse for expired/valid recovery states.
- [x] Run focused login tests; expect missing controls/states to fail.
- [x] Implement real-request pixel loading, field focus status, Caps Lock via `getModifierState('CapsLock')`, non-submitting visibility buttons, and sanitized inline form errors.
- [x] Add themed autofill rules that retain autocomplete/password manager behavior and field focus treatment without layout shift.
- [x] Re-run focused tests; expect all login and recovery cases to pass.

### Task 6: Connect RetroAlert to auth and sign-out flows

**Files:**
- Modify: `src/features/auth/AuthProvider.tsx`
- Modify: `src/features/auth/AuthProvider.test.tsx`
- Modify: `src/features/auth/LoginPage.tsx`
- Modify: `src/features/auth/LoginPage.test.tsx`
- Modify: `src/features/library/LibraryPage.tsx`
- Modify: `src/features/library/LibraryPage.test.tsx`

**Interfaces:**
- `AuthProvider` consumes `useRetroAlert()` from the outer provider.
- Sign-in, password-recovery request, password update, successful sign-out, and unexpected session loss notify only after the Supabase operation/event confirms the result.
- The sidebar calls a page-level sign-out handler that awaits `confirm()` before `signOut()`.

- [x] Test that auth success is not announced on rejection; recovery remains account-neutral; session expiration is deduplicated; sign-out cancel does not call Supabase; confirmed sign-out calls it once; sign-out failure keeps the session and shows an error; private content disappears immediately after session loss.
- [x] Run focused auth/library tests and confirm new flow assertions fail before implementation.
- [x] Wire global alerts while keeping session removal immediate; ensure protected library content unmounts on `SIGNED_OUT` before any visual exit finishes.
- [x] Add alert copy exactly as specified in the approved spec and report accessibility roles/status.
- [x] Re-run focused tests; expect all auth transitions to pass.

### Task 7: Verify visual, responsive, motion, and deployment edges

**Files:**
- Modify: `docs/setup.md`
- Modify tests as needed only for uncovered spec behavior.

- [x] Run all focused tests, then `npm.cmd test -- --run`, `npm.cmd run lint`, and `npm.cmd run build`.
- [ ] Check light/dark mode, 320/375/768/1024/1440/1920 widths, reduced motion, and keyboard dialog behavior with browser tooling where available; capture auth screenshots in light, dark, and mobile layouts.
- [ ] Verify no horizontal overflow, title clipping, modal focus escape, stale timers, or hidden critical controls.
- [x] Document Vercel environment variable names and Supabase auth redirect URL for the production domain in setup docs without including key values.
- [x] Review the whole change and confirm no schema changes, no new auth provider, and no private content during transitions.
