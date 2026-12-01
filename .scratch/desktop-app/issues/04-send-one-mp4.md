# 04: Send an MP4 from the right-click menu

**What to build:** The per-User NSIS installer adds "Send to Heavensgate" to the right-click menu of `.mp4` files. Choosing it checks the file, uploads it with a progress window, copies the Share Link and shows a notification. Spec stories 7, 8, 11, 12, 14–19, 24, "Right-click menu", "Sending one file".

**Blocked by:** 03

**Status:** ready-for-agent

- [ ] NSIS `currentUser` installer; hooks write and remove the `HKCU\Software\Classes\SystemFileAssociations\.mp4\shell\Heavensgate` key as the spec lists (`MUIVerb`, `Icon`, `MultiSelectModel=Player`, `command`)
- [ ] With a file argument, the app runs the send flow; without one, it shows the account window
- [ ] Not signed in, or a 401 response: sign-in first, then continue
- [ ] Copied `upload-check.ts` and `makeThumbnail` run in the front end on the file through the asset protocol, without loading it whole
- [ ] Rust streams the PUT from disk with progress events; the thumbnail PUT also goes through Rust
- [ ] Title is the file name without its extension, cut to 100 characters
- [ ] Success: link on the clipboard, a "Share Link copied" notification, and the window closes; failure: the window stays open with the reason; a 426 shows its message
- [ ] A Content-Security-Policy in `tauri.conf.json` (replacing the scaffold's `csp: null`) that allows only the app itself, Tauri IPC and the asset protocol
- [ ] Tests: the copied `upload-check` tests pass with the H.264 and HEVC fixtures
- [ ] Manual: install without admin rights; send a real OBS MP4 and post the link in Discord; send an HEVC MP4 and see it refused; uninstall removes the menu entry
