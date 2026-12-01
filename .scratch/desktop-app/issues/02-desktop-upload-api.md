# 02: Upload API for the Desktop App

**What to build:** The Desktop App signs in with a username and password and gets a bearer token. It then uploads through two JSON routes that reuse the existing Video rules, and an outdated Desktop App gets a clear refusal. Spec stories 4, 12, 24, "Upload API (site)".

**Blocked by:** none

**Status:** ready-for-agent

- [x] Better Auth `bearer()` plugin added; `POST /api/auth/sign-in/username` returns the token in `set-auth-token`
- [x] Requests with no `Origin` or cookie (the Desktop App's Rust side) pass Better Auth's origin check; any config change gets a one-line why-comment
- [x] `POST /api/desktop/start` and `POST /api/desktop/confirm` call `startUpload` and `confirmUpload` with `r2`; confirm returns `shareLink` and revalidates `/`
- [x] No session gives 401 "Sign in again."; `VideoRefused` gives 400 with its message
- [x] `X-Desktop-App-Version` below `MIN_DESKTOP_APP_VERSION` (in `src/lib/desktop.ts`), or missing, gives 426 "Download the new version from Settings."
- [x] Tests: the version gate (missing, lower, equal, higher); the handlers' 401, 400 and success responses; a revoked session's bearer token is refused

## Comments

**2026-12-01, branch `loading-states`:**
- Built test-first through `src/lib/desktop.ts` (`handleDesktopStart`/`handleDesktopConfirm` take a `Request` and return a `Response`; the route files pass in `r2`). 16 tests in `desktop.test.ts`; the full suite (57), tsc, eslint and `next build` pass.
- Origin check: no config change needed. Better Auth's `validateOrigin` only runs when the request carries a cookie, and the Desktop App sends none. Tests can't prove this (the check is skipped under `NODE_ENV=test`), so it was read from `origin-check.mjs` in 1.7.29.
- The response field is `shareLink` (glossary term), not `shareUrl`; the spec is updated.
- Fixed a hole found on the way: `confirmUpload` spread the whole client-sent `upload` into the insert, so a crafted request (server action or this API) could set `userId`, `id` or `createdAt`. It now inserts only the declared fields; separate commit, with a test.
- A body that isn't a JSON object gets 400 "Bad request." rather than a 500. Confirm revalidates `/` only on success.
- Not verified live against Neon/R2. Not tested: removing a User ends their bearer sessions (only revoke is tested; removal deletes the sessions the same way).