# Spec: Desktop App

**Status:** ready-for-agent

## Problem Statement

Sharing a Video takes too many steps. A User has to open the site, sign in if their session expired, pick the file, wait for the upload and copy the Share Link. Users record with OBS on Windows and already have the file open in Explorer, so they'd rather right-click it and get the Share Link straight away. Website sessions also run out after 7 days, so even the site regularly asks them to sign in again.

## Solution

Two parts:

- **The Desktop App** (its own repository, [bastias1/keytoheavensgate-video-desktop](https://github.com/bastias1/keytoheavensgate-video-desktop), Tauri): an installer adds **Send to Heavensgate** to the Windows right-click menu for `.mp4` and `.mkv` files. Choosing it checks each file, remuxes `.mkv` to `.mp4`, uploads it with a progress window and copies the Share Links to the clipboard. A Start menu shortcut opens a small window for signing in and out. Its windows use the site's look.
- **The site** (this repository): a "Remember me" checkbox on sign-in that keeps a session alive as long as it's used, an upload API the Desktop App can call with a bearer token, and a download link on the Settings page.

The decisions behind this are in `docs/adr/0003-desktop-app-checks-and-remuxes-on-the-users-pc.md`. See `GLOSSARY.md` for the vocabulary (User, Admin, Video, Share Link, Desktop App).

## User Stories

### Staying signed in

1. As a User, I want a "Remember me" checkbox on the website's sign-in form, so that I don't have to sign in again every week.
2. As a User who checked "Remember me", I want to stay signed in for as long as I use the site at least once every 400 days.
3. As a User who left "Remember me" unchecked, I want my session to end when I close the browser (at most 1 day), so that a shared computer doesn't keep me signed in.
4. As a User, I want a new password from an Admin, or my removal, to still sign me out everywhere at once, including the Desktop App.

### Installing

5. As a User, I want to download the Desktop App from the Settings page, so that I get it from the same place I trust.
6. As a User, I want the Settings page to tell me Windows will show a "Windows protected your PC" warning the first time, and how to get past it (More info → Run anyway).
7. As a User, I want to install it without admin rights.
8. As a User, I want to uninstall it from Apps & features, which also removes the right-click entry.

### Signing in

9. As a User, I want to open the Desktop App from the Start menu and sign in with my username and password, with a "Remember me" checkbox, so that it works the same as the site.
10. As a User, I want the Start menu window to show who I'm signed in as, with a Sign out button.
11. As a User who isn't signed in, I want "Send to Heavensgate" to show the sign-in form first and then carry on with the upload.
12. As a User whose session was revoked, I want the Desktop App to ask me to sign in again instead of failing.
13. As a User, I want the Desktop App never to store my password, only the session it gets back.

### Sending Videos

14. As a User, I want "Send to Heavensgate" on the right-click menu of `.mp4` and `.mkv` files (under "Show more options" on Windows 11).
15. As a User, I want a small window with a progress bar while the file uploads.
16. As a User, I want the Share Link copied to the clipboard and a Windows notification ("Share Link copied") when it's done, after which the window closes by itself.
17. As a User, I want the Video titled with the file name minus its extension (cut to 100 characters), so that I don't have to type anything.
18. As a User, I want the same checks as the website (H.264/AAC MP4, at most 90 s, at most 400 MB) before anything uploads, with the same reasons and the OBS fix, so that I never get a Share Link Discord can't play.
19. As a User, I want a failure to keep the window open with the reason, so that I know what to fix.
20. As a User sending an `.mkv`, I want it remuxed to `.mp4` automatically, so that I don't need another program.
21. As a User sending my first `.mkv`, I want the Desktop App to download FFmpeg once, showing that it's doing so.
22. As a User, I want to select several files and send them all at once, getting every Share Link on the clipboard, one per line.
23. As a User sending several files where some fail, I want the Share Links of the ones that worked copied, and the failures listed with their reasons.
24. As a User with an outdated Desktop App, I want a clear "Download the new version from Settings" message instead of a broken upload.

## Implementation Decisions

### Sessions (site)

- `auth.ts`: `session: { expiresIn: 60 * 60 * 24 * 400 }`. Chrome caps cookie lifetimes at 400 days. Better Auth's default `updateAge` (1 day) keeps extending it while it's used.
- `rememberMe` is passed through to `signInUsername` from a shadcn `Checkbox` on `LoginForm` (unchecked by default). Better Auth's built-in "don't remember" applies when it's unchecked: a 1-day session that doesn't extend, with a cookie that ends with the browser. No custom hook.
- Add Better Auth's `bearer()` plugin. A request with `Authorization: Bearer <session token>` is then treated like one with the session cookie. The token is the database session's token, so `revokeUserSessions` and removing the User end it as well.

### Upload API (site)

- Route handlers, because server actions can't be called from outside the site:
  - `POST /api/desktop/start`, with body `Upload`. It returns `{ id, fileUrl, thumbnailUrl }` or `{ error }`.
  - `POST /api/desktop/confirm`, with body `{ id, upload: Upload }`. It returns `{ id, shareLink }` or `{ error }`.
- Both call the existing `startUpload` / `confirmUpload` in `src/lib/videos.ts` with `r2`, through `getSession`. No new Video rules.
- No session gives `401 { error: "Sign in again." }`. A `VideoRefused` gives `400 { error }`. Each route also calls `revalidatePath("/")` after confirming, like the server action does.
- **Version gate:** the Desktop App sends `X-Desktop-App-Version: <semver>`. A missing or lower version than `MIN_DESKTOP_APP_VERSION` (a constant in `src/lib/desktop.ts`) gives `426 { error: "Download the new version from Settings." }`. The gate applies only to these routes.
- Sign-in uses Better Auth's own `POST /api/auth/sign-in/username` with `{ username, password, rememberMe }`. The `bearer()` plugin returns the session token in the `set-auth-token` response header.
- Better Auth checks the `Origin` of POST requests. Verify that requests from the Desktop App's Rust side (no `Origin`, no cookie) are accepted. If not, add the smallest `trustedOrigins` or config change that allows them, and note why in a comment.

### Settings page (site)

- A "Desktop App for Windows" card with a download button pointing at the installer on R2 (`mediaUrl("desktop/Heavensgate-Setup.exe")`), plus the SmartScreen note from story 6.

### Desktop App repository

- Its own repository, `bastias1/keytoheavensgate-video-desktop` (it started in `desktop/` here and moved with its history): Tauri 2 with a Vite + React + TypeScript front end. It is a standalone project (own `package.json`, lockfile, configs) and never imports from the site: anything shared (`globals.css`, `upload-check.ts`, `makeThumbnail`) is copied.
- **Look:** copy the site's `src/app/globals.css` (theme tokens, fonts, `glass`) and add the same shadcn/ui components with `npx shadcn@latest add`. No `Sky` background. The copy is one-off; drift from the site is accepted.
- **Build-time constants:** the site's base URL and the app version (from `src-tauri/Cargo.toml`, which the installer also uses).

### Front end vs. Rust

- **All network calls go through Rust commands** (reqwest), never `fetch` from the webview. This avoids CORS against the site and the R2 bucket. It also means the 400 MB PUT is streamed from disk with progress events, instead of loaded into webview memory.
- **The front end does what browsers do well**, reusing the site's code:
  - `src/lib/upload-check.ts`, copied: codec, duration and size check through mp4box.
  - Thumbnail generation, copied from `upload-box.tsx`'s `makeThumbnail`: a `<video>` seeked to about 1 s and drawn to a canvas as JPEG.
  - It reads the local file through Tauri's asset protocol (`convertFileSrc`). If `checkFile` needs a `Blob`, give it one that reads byte ranges from the asset URL, so the 400 MB file is never loaded whole.
- **Rust does the rest:**
  - Rust commands for sign in, sign out, start, PUT with progress, confirm and remux.
  - The session token in Windows Credential Manager (`keyring` crate).
  - Clipboard (`tauri-plugin-clipboard-manager`) and notification (`tauri-plugin-notification`).

### Right-click menu and several files

- The NSIS installer is per User (`installMode: "currentUser"`). Its installer hooks write and remove, for `.mp4` and `.mkv`:
  - Key: `HKCU\Software\Classes\SystemFileAssociations\<ext>\shell\Heavensgate`
  - `MUIVerb` = `Send to Heavensgate`
  - `Icon` = the app's exe
  - `MultiSelectModel` = `Player`, so the entry still appears with more than 15 files selected
  - `command` = `"<exe>" "%1"`
- Windows starts one process per selected file. `tauri-plugin-single-instance` forwards each later launch's path to the first window, which adds it to its queue.
- Files upload one at a time. The clipboard is written once, after the queue has had no new files for about 1 s and the last file has finished.
- Opened with no file argument (from the Start menu), the app shows the account window.

### Sending one file

1. If no stored token, show sign-in. On success, continue.
2. If it's an `.mkv`, remux it (see below).
3. Run the copied `checkFile`. On refusal, show the reason.
4. Make the thumbnail.
5. Call start with title, size, width, height and duration.
6. PUT the file (with progress), then the thumbnail.
7. Call confirm.
8. Collect `shareLink`.
9. Delete any temporary remuxed file, whether it worked or not.
10. A 401 at any step clears the stored token and goes back to step 1 for that file.

### Remuxing `.mkv`

- **FFmpeg:**
  - Use a pinned Windows build: a fixed release URL plus its SHA-256 in the Rust source.
  - It's downloaded on first need to `%LOCALAPPDATA%\Heavensgate\ffmpeg\`, with a progress state in the window.
  - A hash mismatch deletes the download and refuses with a message.
  - It's reused afterwards, and the hash is checked again before each run.
- **Command:** `ffmpeg -i <in.mkv> -map 0:v:0 -map 0:a:0? -c copy -movflags +faststart <temp>.mp4` into `%TEMP%`. The checks then run on the output, so HEVC inside an `.mkv` is still refused.
- `.mp4` files upload unchanged.

## Testing Decisions

- **Site** (Vitest, PGlite, the fake storage, like the existing tests):
  - The version gate: missing, lower, equal and higher versions.
  - The start and confirm handlers: 401 without a session, 400 with a `VideoRefused` message, and success returning `shareLink`.
  - A bearer token of a revoked session is refused.
  - Remember me is covered by Better Auth itself, so only check the `expiresIn` value by reading it.
- **Desktop App:**
  - Rust unit tests for the hash check (matching, mismatching, missing file) and for building the FFmpeg arguments.
  - The copied `upload-check` tests run against the same H.264 and HEVC fixtures.
- **Manual, on Windows 11:**
  - Install without admin rights. Check the right-click entry appears for `.mp4`/`.mkv` and not other files, and that uninstall removes it.
  - Send one MP4 and post the link in Discord.
  - Select 20 files and check all links arrive, one per line.
  - Send an HEVC MP4 and check it's refused with the reason.
  - Send an OBS `.mkv` and check FFmpeg downloads once.
  - Revoke the session from the admin page, then send again; it should ask to sign in.
  - Use an old version number and check the 426 message.

## Out of Scope

- Converting HEVC/AV1 or files over 400 MB to H.264 (ADR 0003 names this as the next step; Tuck, GPL-3.0, is the reference for ideas only).
- Automatic updates, code signing, the top-level Windows 11 menu, a system tray icon, macOS or Linux.
- Editing a Video's title from the Desktop App.
- Keeping the Desktop App's CSS in sync with the site.
