# 01: Remember me on the website

**What to build:** The website's sign-in form gets a "Remember me" checkbox. When it's checked, the User stays signed in as long as they visit at least once every 400 days. When it's unchecked, the session ends when the browser closes (at most 1 day). Spec stories 1–4, "Sessions (site)".

**Blocked by:** none

**Status:** ready-for-agent

- [ ] `auth.ts`: `session.expiresIn` set to 400 days, with a one-line comment about Chrome's cap
- [ ] `LoginForm`: shadcn `Checkbox` "Remember me", unchecked by default; `login` passes `rememberMe` to `signInUsername`
- [ ] A new password or removing the User still signs them out at once (existing tests still pass)
- [ ] Manual: sign in with the box unchecked, close the browser and confirm you're signed out; sign in with it checked and confirm the cookie lasts 400 days
