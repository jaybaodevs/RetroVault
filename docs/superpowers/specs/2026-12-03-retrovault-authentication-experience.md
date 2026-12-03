# RetroVault Authentication Experience

## Status

Approved by the user on 2026-12-03.

## Problem

RetroVault currently uses a centered sign-in form. The user wants authentication to feel like opening a small retro computer vault, while keeping the current private account model and Supabase authentication behavior.

## Current project facts

- `AuthProvider` owns session restore, password sign-in, password recovery, password updates, and sign-out.
- `App` switches between the login page and private library based on the restored Supabase session.
- Password recovery is already supported.
- The current library uses the light arcade palette. There is no theme provider, dark theme, or reusable alert/dialog system.
- Sign-out currently runs immediately from the sidebar.
- `PixelMazeArt` is existing pixel art, but it is not a stateful vault illustration.

## Refined scope

### Authentication window

Build a responsive 440–480px retro application window with a functional title-bar theme toggle, RetroVault branding, a stateful pixel-art vault, actual system status, email/password inputs, password visibility, Caps Lock guidance, an unlock button, and password recovery. Use the existing Silkscreen and Space Mono families, retro palette, thick ink outlines, and hard shadows. Keep the form usable from 320px wide and while the mobile keyboard is open.

Use low-contrast, decorative SVG/CSS background details that do not capture input, compete with the window, or create horizontal overflow. Keep decoration sparse on mobile.

### Shared theme

Add one lightweight theme provider because no provider currently exists. Persist only the light/dark preference, apply it before first paint where practical, and share it between authentication and the library. Preserve the light palette; define a complementary dark palette using the same arcade accents. Do not store credentials or auth state in the theme store.

### Authentication and system states

Keep Supabase as the source of truth. Login success, password reset success, sign-out success, session loss, and connection errors may show feedback only after the corresponding event or request actually succeeds/fails. Keep invalid credentials inline and account-neutral. Normal token refresh must not look like expiration. Offline/online events can update visible status, but reconnection must never resubmit credentials. The existing protected-route behavior remains immediate when the session disappears.

The vault illustration receives explicit states from real UI/auth activity: idle, email focus, password focus, authenticating, invalid credentials, success, recovery, offline, and locked. It is decorative to assistive technology; matching status text announces meaningful changes.

### RetroAlert

Create one small, reusable, theme-aware alert provider and dialog for this feature. Use native dialog behavior where practical for focus containment/restoration and Escape handling. Support informational, success, error, and confirmation alerts, with promise-based confirm/cancel results. Prevent duplicate alerts, clean up timers, announce updates accessibly, and respect reduced motion. Use it for successful login, sign-out confirmation/success, exceptional auth/connection errors, and session expiration. Keep invalid credentials and ordinary form validation inline. Do not migrate unrelated library dialogs in this work.

### Motion and form details

Use one short window entrance and content stagger per authentication-page entry; theme changes must not replay it. Drive vault animations from actual form/auth state, not timers that simulate progress. Use a pixel-block loader only while a real request is pending. Animate physical buttons and field focus without layout shifts. Add Caps Lock detection on password fields, password visibility toggles that do not submit, and autofill styling that preserves password-manager behavior.

Do not continuously float background decorations; reserve motion for the one-time entrance and meaningful user/authentication state changes.

All motion has a reduced-motion alternative. Dialogs and forms remain operable before animations finish. Use the existing auth context and route guard; do not add registration, social sign-in, new database schema, or another auth state system.

## Design direction

- **Color:** light ink `#151515`, paper `#F8F2E7`, raised paper `#FFFDF8`; arcade yellow `#FFDA3E`, pink `#F28BC9`, mint `#76E7BC`, lavender `#B88AF2`, and sky `#98DBEE`. Dark mode changes surfaces and foreground tokens while retaining these accents.
- **Type:** Silkscreen for RetroVault/system headings; Space Mono for controls, copy, status, and dialog descriptions. No additional font family.
- **Layout:** on desktop, a compact centered OS window with title bar, vault/brand zone, status, and a one-column form; on narrow screens, a full-width window with scrollable page and simplified background.
- **Principle:** the vault is the one expressive focal point; background ornaments and status chrome stay quiet and useful.

## Acceptance checks

- Existing login, password recovery, password update, session restore, and route protection remain functional.
- Theme selection persists and applies to both login and library without flash where practical.
- Every success alert follows a real successful operation; sign-out confirmation can be cancelled.
- Invalid credentials remain generic and inline; session refresh does not trigger expiration feedback.
- Password visibility, Caps Lock hint, duplicate-submit prevention, offline notice, and retry work without losing entered email.
- Vault states reflect real state; no fake progress or credentials in persistent storage.
- Dialog keyboard handling, focus restoration, form labels, announcements, contrast, touch targets, and reduced motion are covered.
- Layout works at 320, 375, 768, 1024, 1440, and 1920px; no horizontal overflow.
- Focused tests, full tests, lint, typecheck/build pass. Live Supabase email delivery and deployment configuration are reported separately if they cannot be exercised locally.

## Verification limits

Mocked tests can cover auth outcomes and UI states. Live password email delivery, deployed redirect configuration, and browser-specific autofill/mobile-keyboard behavior require manual checks in the user's Supabase/Vercel project and target browsers.
