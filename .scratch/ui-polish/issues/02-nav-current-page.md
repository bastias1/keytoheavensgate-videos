# 02: Nav highlights the current page

**What to build:** The Nav's filled pill follows the current page instead of always sitting on "Heavensgate". Spec story 5.

**Blocked by:** none

**Status:** ready-for-agent

- [x] "Heavensgate" is highlighted only on `/`, "Admin" on every `/admin/*` page, "Settings" on `/settings`
- [x] The highlighted item has `aria-current="page"`, like the Admin tabs

## Comments

**2026-12-03, branch `ui-polish`:**
- `Nav` stays a server component (it reads the session); each item is a client `NavLink` (`src/components/nav-link.tsx`) that reads `usePathname`. "/" matches only itself; other items match their path and anything under it, so `/administrator` wouldn't light up "Admin".
- The Share Page (`/v/…`) now highlights nothing, which follows from "Heavensgate only on `/`".
- `src/components/nav.test.tsx` renders the Nav at `/`, `/admin`, `/admin/users`, `/admin/videos`, `/settings` and a Share Page and checks which link has `aria-current="page"`.
- Typecheck, lint and the full suite pass. Not yet looked at in a browser (needs a signed-in session).
