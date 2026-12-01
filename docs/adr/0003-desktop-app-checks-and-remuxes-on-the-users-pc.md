# The Desktop App checks and remuxes Videos on the User's PC

Users want to send a Video from the Windows right-click menu and get its Share Link on the clipboard without opening the site. The Desktop App skips the upload page, so it would also skip the browser-only checks in ADR 0002. It runs those checks itself: it reads the MP4 header for codec, duration and size before uploading. It also remuxes OBS `.mkv` recordings to `.mp4` (stream copy with `+faststart`) using FFmpeg, which runs on the User's PC so the server still converts nothing. FFmpeg is downloaded on the first `.mkv`, pinned by SHA-256, so the app stays small for Users who only send MP4s. The app is built with Tauri so its windows look like the site, It lives in its own repository (`bastias1/keytoheavensgate-video-desktop`), so it copies the site's CSS and upload-check code instead of importing them.

## Considered Options

- Checking on the server after upload: rejected. It would need ranged reads of the file from R2, while the Desktop App already has the file locally.
- Bundling FFmpeg (about 90 MB) or making a minimal custom build: rejected in favour of downloading it on first use.
- Converting HEVC/AV1 or oversized files to H.264 on the User's PC: not yet. FFmpeg is already there, so this is the next step if refusals become common.
- Native Win32 or egui instead of Tauri: lighter, but they wouldn't look like the site.
