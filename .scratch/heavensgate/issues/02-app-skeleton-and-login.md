# 02: App skeleton and login

**What to build:** The Heavensgate app deployed at `videos.keytoheavensgate.me`, where an Admin created by a local script can log in, see an empty astrm-style dashboard and log out. Nobody can sign up.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Next.js App Router (TypeScript), Tailwind and shadcn/ui, deployed on Vercel at `videos.keytoheavensgate.me`
- [x] Neon Postgres connected through Drizzle, with migrations committed
- [x] Better Auth with the username and admin plugins; public sign-up disabled
- [x] A local `create-admin` command prompts for a username and password and creates an Admin
- [x] `/login` works, and a wrong password shows a generic error
- [x] `/` requires login, redirects to `/login` otherwise, and shows an empty dashboard with a logout control
- [x] Light-only astrm style: sky-to-white gradient, frosted-glass pill nav, thin large headings, glass cards, readable body text, and a layout that works at phone width
- [x] Vitest set up with a PGlite-backed test database
- [x] Test: the sign-up endpoint refuses to create an account
- [x] All environment variables listed in the spec are documented in an example env file

## Comments

**2026-11-30, branch `ticket-02-app-skeleton`:**
- Built and verified locally against a temporary local database: login, wrong-password error, dashboard redirect, logout, closed sign-up (HTTP 400), and phone-width layout.
- The app now runs only against Neon, because a local file database crashed under the dev server. A Neon dev branch is needed to run it locally again.
- Still open: create the Neon project, run `npm run db:migrate`, create the Vercel project with `DATABASE_URL`, `BETTER_AUTH_SECRET` and `BETTER_AUTH_URL`, point `videos.keytoheavensgate.me` at it, and create the first Admin.
