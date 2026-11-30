# 06: Admin panel

**What to build:** An Admin opens `/admin` to create Users (username plus initial password), set a new password for a User, and remove a User. Removing a User deletes all their Videos. The Admin also sees every Video with its owner and can delete any of them. Non-Admins can neither see the page nor call its actions.

**Blocked by:** 04

**Status:** ready-for-agent

- [x] `/admin` is linked in the nav only for Admins; non-Admins are redirected or get a 403
- [x] Create User with a username and initial password; a duplicate username is refused with a clear message
- [x] Set a new password for any User
- [x] Remove User (with confirmation) deletes their Videos' R2 objects and records, then the account
- [x] All Videos are listed with owner, thumbnail, title and created time; any of them can be deleted
- [x] Every admin action checks the Admin role on the server
- [x] Tests (seam 1): removing a User deletes their Videos and objects; a non-Admin calling any admin action is refused; an Admin can delete another User's Video
