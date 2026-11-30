# 04: My Videos list and delete

**What to build:** The dashboard lists the logged-in User's own Videos, newest first, with thumbnail, title and length, plus a copy-link button on each. A User can delete a Video after confirming. That removes its file, thumbnail and record, and its Share Link then shows "Video not found".

**Blocked by:** 03

**Status:** ready-for-agent

- [x] Dashboard list shows only the session User's Videos, newest first, with thumbnail, title, length and a copy-link button
- [x] Delete asks for confirmation, then removes both R2 objects and the record
- [x] A deleted Video's Share Link returns the "Video not found" page
- [x] Server rule: only the owner (or an Admin) can delete; anyone else is refused
- [x] Tests (seam 1): the owner deletes and both objects are gone; another User's delete is refused; listing returns only the session User's Videos
