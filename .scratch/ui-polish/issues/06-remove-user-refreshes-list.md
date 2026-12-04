# 06: Removing a User refreshes the list

**What to build:** After an Admin removes a User, the row leaves the table once the server confirms. `removeUserAction` already calls `revalidatePath("/admin", "layout")`, yet the row stays until a reload: find out why and fix it. Spec story 12.

**Blocked by:** none

**Status:** ready-for-agent

- [x] Root cause: not reproducible, see Findings
- [ ] The row leaves after the server confirms; the `⋯` button shows its spinner meanwhile
- [ ] "User removed." toast on success; failures keep today's error toast

## Findings

Could not reproduce on the current code (dev server, throwaway User): the row leaves about 1.5 s after confirming, with no explicit refresh, so `revalidatePath("/admin", "layout")` works. The original stuck row was likely fixed by the earlier layout and loading changes, or needs a User with Videos to show. The change here adds the "User removed." toast; the `⋯` spinner already covers the wait.
