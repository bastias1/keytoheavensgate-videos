# 01: Loading feedback for filters and the pager

**What to build:** While a Videos filter change or a pager click loads, the current list fades and a spinner sits on top (after 200 ms). Spec stories 1, 2, 3.

**Blocked by:** none

**Status:** ready-for-agent

- [x] `VideoFilters` runs `router.replace` inside a transition, and the list shows the pending state while it runs
- [x] Pager links on the Users and Videos tabs show the same pending state
- [x] The filter bar stays usable while pending
- [x] Spinner only appears when the wait passes 200 ms (`appear-late`)

## Comments

**2026-12-02, branch `ui-polish`:**
- Follows the `data-pending` pattern from Next's "interactive apps" guide: `VideoFilters` and `Pager` set `data-pending` while their transition runs; the admin `<main>` is a `group`, and `PendingList` (in `src/components/loading.tsx`) fades its list and shows a spinner with `group-has-data-pending:`.
- `Pager` is now a client component. Its links used to be plain `<a>`s (full page reloads); they now do a client `router.push` in a transition, and modified clicks (new tab) are left to the browser.
- Typecheck and lint pass. Not yet looked at in a browser.
