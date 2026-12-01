# Spec: Admin tabs

**Status:** ready-for-agent

## Problem Statement

The admin page is one long page: a create form, one card for each User (with an inline password form), then every Video ever uploaded. As the group and its Videos grow, it gets hard to scan. You can't find one User's Videos or a given week's uploads. Setting a password also makes the Admin come up with one and type it.

## Solution

Split `/admin` into two tabs, each its own URL:

- **Users** (`/admin/users`): the Create User form above a compact, paged table of Users. Each row has an actions menu with **Set new password** and **Remove**. Each row's Video count links to that User's Videos.
- **Videos** (`/admin/videos`): the existing Video rows, paged, with filters for the User and the upload date.

**Set new password** stops asking the Admin to type a password. After confirming, the app generates one, signs the User out everywhere, and shows it once.

See `GLOSSARY.md` for the vocabulary (User, Admin, Video, Share Link).

## User Stories

### Tabs

1. As an Admin, I want Users and Videos on separate tabs, so that each one is short enough to scan.
2. As an Admin, I want each tab at its own URL, so that I can bookmark or reload a tab and land back on it.
3. As an Admin, I want `/admin` to open the Users tab, so that the Nav's Admin link still works.

### Users tab

4. As an Admin, I want the Create User form above the Users table, so that adding someone stays one step.
5. As an Admin, I want Users in a compact table with Username, Created, Videos and Actions columns, so that I can compare them at a glance.
6. As an Admin, I want **Admin** and **(you)** tags next to usernames, so that I can see who else is an Admin and which row is mine.
7. As an Admin, I want each User's Video count to link to the Videos tab filtered to that User, so that I can review what they uploaded.
8. As an Admin, I want a row's actions in a `⋯` dropdown menu, so that the table stays compact.
9. As an Admin, I want no actions menu on my own row (no Remove, no Set new password), so that I can't lock myself out. I change my own password in Settings.
10. As an Admin, I want Removing a User to keep its current behaviour, so that their Videos are deleted and their Share Links stop working.
11. As an Admin, I want 20 Users per page with Previous, page numbers and Next, so that a large group stays manageable.

### Set new password

12. As an Admin, I want **Set new password** to ask for confirmation in an alert dialog ("Set a new password for alice? Their current one stops working."), so that I don't replace a working password by accident.
13. As an Admin, I want the app to generate the new password, so that I don't have to invent one.
14. As an Admin, I want the generated password shown once with a Copy button, so that I can send it to the User. It is never stored or shown again.
15. As an Admin, I want the User signed out on every device when their password is replaced, so that a stolen session doesn't survive.
16. As a User given a new password, I want to keep using it until I choose to change it in Settings, so that I'm not forced through another step.

### Videos tab

17. As an Admin, I want the Videos tab to keep the current rows (thumbnail, title, duration · owner · date, Copy link, Delete), so that nothing I use today goes away.
18. As an Admin, I want to filter Videos by User with a dropdown of every username plus **Everyone**, so that I can see one person's uploads.
19. As an Admin, I want to filter by an upload date range, from and to (both optional, both days included), so that I can find what was posted in a given period.
20. As an Admin, I want those dates to mean days in my browser's time zone, so that a Video uploaded at 22:00 on Nov 30 counts as Nov 30.
21. As an Admin, I want filters to apply as soon as I change them, without an Apply button.
22. As an Admin, I want 10 Videos per page with Previous, page numbers and Next, so that the page stays fast with many Videos.
23. As an Admin, I want filters and the page number kept in the URL, so that a filtered view can be linked, reloaded and reached from the Users table.
24. As an Admin, I want changing a filter to return me to page 1, so that I never land on an empty page.
25. As an Admin, I want "No Videos match these filters." with a **Clear filters** link when nothing matches, and "Nobody has uploaded a Video yet." only when there are no Videos at all.
26. As an Admin, I want deleting the last Video on a page to take me back to the last page that still has Videos.
27. As an Admin following a link to a User who no longer exists, I want the "no matches" state, not an error.

## Implementation Decisions

### Routes

- `/admin/users` and `/admin/videos` are server-rendered pages. `/admin` redirects to `/admin/users`.
- A shared `src/app/admin/layout.tsx` holds the Nav, the "Admin" heading, the tab bar and the Admin role check (redirect to `/` if not Admin). Each page still calls the role-checking `src/lib/admin.ts` functions, so the layout check is not the only guard.
- Each tab gets its own `loading.tsx` in the existing skeleton style.
- The tab bar uses links styled like the Nav, with `aria-current="page"` on the active tab.

### URL parameters

- **Videos:** `user` (username), `from` and `to` (`YYYY-MM-DD`), `tz` (IANA zone name, e.g. `America/Santiago`), `page` (1-based).
- **Users:** `page`.
- Treat these as untrusted:
  - A bad date or `page` is ignored, and `page` falls back to 1.
  - A `tz` that isn't in `Intl.supportedValuesOf("timeZone")` falls back to UTC.
  - An unknown `user` matches nothing.
  - A `page` past the end shows the last page. Story 26 relies on this.

### Server rules (`src/lib/admin.ts`)

- **`listUsers(headers, page)`** returns one page of Users plus the total count, oldest first. Each User comes with their Video count.
- **`listAllVideos(headers, { user, from, to, tz, page })`** returns one page of Videos plus the total count, newest first.
  - Day bounds are worked out in Postgres from the zone, e.g. `createdAt >= (from::date AT TIME ZONE tz)` and `createdAt < ((to::date + 1) AT TIME ZONE tz)`.
  - The `tz` value is passed as a bound parameter, never spliced into the SQL.
- **`setNewPassword(headers, userId)`** replaces `setPassword`:
  1. Generate the password: 16 characters from an alphabet without lookalikes (`0 O o 1 l I`), using `crypto.randomInt`.
  2. Set it with Better Auth's `setUserPassword`.
  3. Revoke the User's sessions with the admin plugin's `revokeUserSessions`.
  4. Return the password.
- An Admin can't use it on themselves: the server refuses with "Change your own password in Settings.", checked before anything changes.
- The server action returns the password only in its response, and it is never logged.

### UI

- shadcn components to add: `table`, `dropdown-menu`, `select`, `pagination`, `dialog`, `calendar`, `popover`.
- **Date pickers:** the shadcn date picker, a `Calendar` in a `Popover`, styled in the site's glass look.
  - It adds `react-day-picker`, which the shadcn calendar is built on. No other date library is added; it brings its own `date-fns`.
  - The button shows the day in the browser's locale, or "Any day". Days past To (or before From) can't be picked, and a Clear button removes the filter.
- **Users table:** one compact row per User.
  - Columns: Username with Admin/(you) tags, Created (a date in the browser's locale, as `VideoList` does), Videos (a link to `/admin/videos?user=<username>`), and a `⋯` `DropdownMenu`.
- **Set new password:**
  - The menu item opens an `AlertDialog` (reuse `ConfirmButton` if it fits a menu item).
  - On confirm, a `Dialog` shows the password in a read-only field with a Copy button, using the same clipboard and toast pattern as Copy link.
  - Closing the dialog discards the password.
- **Remove:** moves into the menu with its existing confirmation copy.
- **Videos filter bar:** a small client component above `VideoList`.
  - Controls: the User `Select` (Everyone plus every username) and the From and To date pickers.
  - On any change it does `router.replace` with the new search params. It drops `page` and adds `tz` from `Intl.DateTimeFormat().resolvedOptions().timeZone`.
- **Pagination:** shown only when there is more than one page. It sits under the table or list, as links that keep the current filters.
- **Empty states:**
  - "Nobody has uploaded a Video yet." when the unfiltered total is 0.
  - Otherwise, "No Videos match these filters." with a link to `/admin/videos`.

### Removed

- The inline password form in each User card, `setPasswordAction`'s typed-password path, and the old single-page admin layout.

## Testing Decisions

- Test through `src/lib/admin.ts` in `admin.test.ts`, against PGlite with the fake storage, like the existing tests:
  - **`listAllVideos`:**
    - filters by user
    - an unknown user returns nothing
    - `from` and `to` both count their whole day
    - the `tz` boundary: a Video at 01:00 UTC on Dec 1 counts as Nov 30 in `America/Santiago`
    - a bad `tz` falls back to UTC
    - paging and the total count
    - a page past the end returns the last page
  - **`listUsers`:** page size, the total count, Video counts.
  - **`setNewPassword`:**
    - the returned password logs in and the old one doesn't
    - the User's existing sessions are gone
    - the password has 16 characters and none of the lookalikes
    - a non-Admin is refused
    - an Admin targeting themselves is refused and their password is unchanged
- The UI pieces (filter bar, menu, dialogs) are checked by hand in the browser. No component tests.

## Out of Scope

- Expanding a User row inline to show their Videos (the link to the filtered Videos tab replaces it).
- Forcing a password change at next login.
- Search by title, sorting by column, or a choice of page size.
- A users table on the dashboard or any change to non-Admin pages.
- Editing usernames or roles.
