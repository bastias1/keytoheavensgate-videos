# 04: Send an MP4 from the right-click menu

**What to build:** The per-User NSIS installer adds "Send to Heavensgate" to the right-click menu of `.mp4` files. Choosing it checks the file, uploads it with a progress window, copies the Share Link and shows a notification. Spec stories 7, 8, 11, 12, 14–19, 24, "Right-click menu", "Sending one file".

**Blocked by:** 03

**Status:** ready-for-agent

- [x] NSIS `currentUser` installer; hooks write and remove the `HKCU\Software\Classes\SystemFileAssociations\.mp4\shell\Heavensgate` key as the spec lists (`MUIVerb`, `Icon`, `MultiSelectModel=Player`, `command`)
- [x] With a file argument, the app runs the send flow; without one, it shows the account window
- [x] Not signed in, or a 401 response: sign-in first, then continue
- [x] Copied `upload-check.ts` and `makeThumbnail` run in the front end on the file through the asset protocol, without loading it whole
- [x] Rust streams the PUT from disk with progress events; the thumbnail PUT also goes through Rust
- [x] Title is the file name without its extension, cut to 100 characters
- [x] Success: link on the clipboard, a "Share Link copied" notification, and the window closes; failure: the window stays open with the reason; a 426 shows its message
- [x] A Content-Security-Policy in `tauri.conf.json` (replacing the scaffold's `csp: null`) that allows only the app itself, Tauri IPC and the asset protocol
- [x] Tests: the copied `upload-check` tests pass with the H.264 and HEVC fixtures
- [ ] Manual: install without admin rights; send a real OBS MP4 and post the link in Discord; send an HEVC MP4 and see it refused; uninstall removes the menu entry

## Comments

**2026-12-01, branch `loading-states`:**
- One Rust command, `send_video`, does start, then the streamed PUT, the thumbnail PUT and confirm. The streamed PUT reads 1 MB chunks, reports progress over a Tauri `Channel`, and sets `Content-Length` explicitly because the URL is signed with it. `send_video` takes the path from the app's own file argument, never from the webview. `copy_share_link` writes the clipboard and shows the notification; the front end then closes the window.
- A 401 becomes `"Sign in again."` (`api::SIGN_IN_AGAIN`, the site's own 401 message). Rust forgets the token, and `Send.tsx` compares against the same string to show the log-in form, then starts the file again. The window first asks the site who is logged in (spec step 1). 400 and 426 show the site's `{ error }`.
- The asset protocol's scope is empty in `tauri.conf.json`; at start-up only the file argument is allowed. The only change to the copied `checkFile` is that it takes anything with `size` and `slice().arrayBuffer()`. `Send.tsx` gives it a reader that fetches byte ranges and keeps asking until each slice is full, because Tauri sends at most 1000 KiB per range and the check asks for 1 MiB.
- CSP: `default-src 'self'`, `connect-src` IPC and asset, `media-src` asset, and `style-src 'self' 'unsafe-inline'` (Base UI sets inline styles). In Chromium 156, a cross-origin fetch with one `Range` header got no CORS preflight. That matters because the asset protocol doesn't answer preflights.
- Bundle targets are now `["nsis"]` only: an MSI wouldn't have the right-click hooks and needs admin. A debug NSIS build compiled the hooks, and its `installer.nsi` uses `RequestExecutionLevel user`.
- The title is cut to 100 UTF-16 units, the same count the site uses, without leaving half an emoji.
- Tests: 6 new mockito tests in `api.rs`: start, confirm, 401, the 426 message, the streamed PUT with its length and progress, and a failed PUT. The copied `upload-check` tests pass against the H.264/HEVC fixtures copied to `desktop/test/fixtures`.
- Not run end to end: the window was never driven. The manual checks are yours. Your run will also be the first real use of the asset-protocol reads, the thumbnail canvas and the notification.
