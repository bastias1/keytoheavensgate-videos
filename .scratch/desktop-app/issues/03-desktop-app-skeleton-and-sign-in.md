# 03: Desktop App skeleton and sign-in

**What to build:** Scaffold the Tauri app in `desktop/` (its own repository later) with the site's look. Opening it from the Start menu shows a sign-in form (username, password, "Remember me") or, once signed in, who you are with a Sign out button. Spec stories 9, 10, 13, "Desktop App repository", "Front end vs. Rust".

**Blocked by:** 02

**Status:** ready-for-agent

- [ ] `desktop/` scaffolded as a standalone project (own `package.json` and lockfile, nothing imported from `../src`): Tauri 2, Vite + React + TypeScript
- [ ] The site's `globals.css` copied; shadcn/ui components added with `npx shadcn@latest add` (`button`, `input`, `label`, `checkbox`, `card`, `progress`); no `Sky`
- [ ] Build-time site URL and app version; every request sends `X-Desktop-App-Version`
- [ ] Rust commands for sign-in and sign-out (reqwest); the token is stored in Windows Credential Manager (`keyring`) and the password is never stored
- [ ] The sign-in form shows the site's "Wrong username or password." on failure
- [ ] Sign out removes the token locally and calls Better Auth's sign-out
- [ ] Manual: sign in, restart the app and see you're still signed in; sign out
