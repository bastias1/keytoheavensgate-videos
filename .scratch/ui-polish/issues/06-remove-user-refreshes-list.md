# 06: Removing a User refreshes the list

**What to build:** After an Admin removes a User, the row leaves the table once the server confirms. `removeUserAction` already calls `revalidatePath("/admin", "layout")`, yet the row stays until a reload: find out why and fix it. Spec story 12.

**Blocked by:** none

**Status:** ready-for-agent

- [ ] Root cause found and written in a comment below
- [ ] The row leaves after the server confirms; the `⋯` button shows its spinner meanwhile
- [ ] "User removed." toast on success; failures keep today's error toast
