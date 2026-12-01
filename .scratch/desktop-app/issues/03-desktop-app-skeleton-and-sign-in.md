# 03: Desktop App skeleton and sign-in

**What to build:** Scaffold the Tauri app in `desktop/` (its own repository later) with the site's look. Opening it from the Start menu shows a sign-in form (username, password, "Remember me") or, once signed in, who you are with a Sign out button. Spec stories 9, 10, 13, "Desktop App repository", "Front end vs. Rust".

**Blocked by:** 02

**Status:** ready-for-agent

- [x] `desktop/` scaffolded as a standalone project (own `package.json` and lockfile, nothing imported from `../src`): Tauri 2, Vite + React + TypeScript
- [x] The site's `globals.css` copied; shadcn/ui components added with `npx shadcn@latest add` (`button`, `input`, `label`, `checkbox`, `card`, `progress`); no `Sky`
- [x] Build-time site URL and app version; every request sends `X-Desktop-App-Version`
- [x] Rust commands for sign-in and sign-out (reqwest); the token is stored in Windows Credential Manager (`keyring`) and the password is never stored
- [x] The sign-in form shows the site's "Wrong username or password." on failure
- [x] Sign out removes the token locally and calls Better Auth's sign-out
- [ ] Manual: sign in, restart the app and see you're still signed in; sign out

## Comments

**2026-12-01, branch `loading-states`:**
- Scaffolded with `create-tauri-app` (react-ts, Tauri 2). `globals.css` is byte-identical to the site's; the six shadcn components came from `npx shadcn@latest add` with the site's `components.json` (they match the site's except for `"use client"`).
- Network lives in `src-tauri/src/api.rs` (reqwest) with 6 `cargo test`s against a mockito site: version header and token/username on sign-in, the site's message for 401 and 422, sign-out sends the bearer token, an ended session has no username, an unreachable site says so.
- Unchecked "Remember me" keeps the token in memory only, so it ends when the app closes, like a browser session; checked stores it in Windows Credential Manager (`keyring` 4, service `Heavensgate`, user `session`).
- Opening the window checks the session with the site, so a new password, a revoke or removal shows the log-in form and forgets the stored token.
- Wording follows the site ("Log in", "Log out"). 429 gets its own "Too many attempts" message.
- The version comes from `src-tauri/Cargo.toml` (`tauri.conf.json` has none, so the installer uses it too); the spec now says so.
- Checked the look in a browser at 440x600 (Vite dev server): it matches the site's log-in page. Not run as a real Tauri window, and no real sign-in: that needs your credentials, so the manual check above is yours. Build against your local site with `$env:HEAVENSGATE_SITE_URL = "http://localhost:3000"; npm run tauri dev`.
- `tauri.conf.json` still has the scaffold's `csp: null`; ticket 04 sets a CSP when it adds the asset protocol.