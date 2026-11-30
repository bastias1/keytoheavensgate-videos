# 02: App skeleton and login

**What to build:** The Heavensgate app deployed at `videos.keytoheavensgate.me`, where an Admin created by a local script can log in, see an empty astrm-style dashboard and log out. Nobody can sign up.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Next.js App Router (TypeScript), Tailwind and shadcn/ui, deployed on Vercel at `videos.keytoheavensgate.me`
- [ ] Neon Postgres connected through Drizzle, with migrations committed
- [ ] Better Auth with the username and admin plugins; public sign-up disabled
- [ ] A local `create-admin` command prompts for a username and password and creates an Admin
- [ ] `/login` works, and a wrong password shows a generic error
- [ ] `/` requires login, redirects to `/login` otherwise, and shows an empty dashboard with a logout control
- [ ] Light-only astrm style: sky-to-white gradient, frosted-glass pill nav, thin large headings, glass cards, readable body text, and a layout that works at phone width
- [ ] Vitest set up with a PGlite-backed test database
- [ ] Test: the sign-up endpoint refuses to create an account
- [ ] All environment variables listed in the spec are documented in an example env file
