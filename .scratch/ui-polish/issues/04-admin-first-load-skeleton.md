# 04: Skeleton on the Admin page's first load

**What to build:** `/admin` shows a skeleton while the session check and the Users tab load. Today `admin/layout.tsx` awaits `requireSession()` before `users/loading.tsx` can show, and nothing above it has a loading boundary. Spec story 4.

**Blocked by:** none

**Status:** ready-for-agent

- [ ] First load of `/admin` and `/admin/users` shows the Nav pill, "Admin" title, tab bar and the Users placeholder
- [ ] First load of `/admin/videos` shows a matching skeleton
- [ ] Switching tabs keeps today's in-layout loading states
