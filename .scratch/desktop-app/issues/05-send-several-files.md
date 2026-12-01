# 05: Send several files at once

**What to build:** Selecting several files and choosing "Send to Heavensgate" uploads them all in one window. Every Share Link is then copied, one per line. Spec stories 22, 23, "Right-click menu and several files".

**Blocked by:** 04

**Status:** ready-for-agent

- [x] `tauri-plugin-single-instance` forwards later launches' paths to the first window's queue
- [x] The window lists each file with its state (waiting, uploading with progress, done, failed with reason)
- [x] Files upload one at a time; the clipboard is written once, after about 1 s with no new files and the last file finished
- [x] Links of successful files are copied even when others fail; the window stays open if any failed
- [ ] Manual: select 20 MP4s (more than Windows' default limit of 15) and check the menu entry shows and all 20 links arrive

## Comments

**2026-12-01, branch `loading-states`:**
- Rust keeps an append-only queue of paths (the first launch's argument, then each forwarded one) and emits `files-changed`; the window re-reads the whole list, so a file forwarded before the window listens isn't lost. `send_video` takes the path and only sends queued ones.
- The notification says "N Share Links copied" when there are several. Not run on Windows yet: the 20-file manual check is still open.
