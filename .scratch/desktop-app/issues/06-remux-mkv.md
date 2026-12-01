# 06: Send an .mkv (remux with FFmpeg)

**What to build:** "Send to Heavensgate" also appears on `.mkv` files. The first `.mkv` downloads a pinned FFmpeg build and checks its hash. Each `.mkv` is then remuxed to a temporary `.mp4` with faststart, which goes through the same checks and upload as an MP4. Spec stories 20, 21, "Remuxing `.mkv`".

**Blocked by:** 04

**Status:** ready-for-agent

- [x] Installer hooks add and remove the same menu entry for `.mkv`
- [x] Pinned FFmpeg release URL and SHA-256 in the Rust source; downloaded to `%LOCALAPPDATA%\Heavensgate\ffmpeg\` with a progress state; a mismatch deletes it and refuses with a message; the hash is checked again before each run
- [x] Remux: `-map 0:v:0 -map 0:a:0? -c copy -movflags +faststart` into `%TEMP%`; the temporary file is deleted after success or failure
- [x] HEVC inside an `.mkv` is refused by the normal check after the remux
- [x] Tests (Rust): hash check (match, mismatch, missing file) and the FFmpeg arguments
- [ ] Manual: an OBS `.mkv` uploads and plays in Discord; a second `.mkv` doesn't download FFmpeg again

## Comments

**2026-12-01, branch `loading-states`:**
- FFmpeg is `eugeneware/ffmpeg-static` b6.1.1's `ffmpeg-win32-x64`: a single 83 MB `ffmpeg.exe`, so no zip to unpack. The pinned SHA-256 is the digest GitHub reports for that release asset; it wasn't downloaded here to check.
- `ensure` runs before every remux, so the hash is checked before each run; a changed or partial `ffmpeg.exe` is downloaded again. The remux goes to `%TEMP%\heavensgate-<nanos>.mp4`; the window deletes it with `discard_remux` once it's sent or refused.
- `hooks.nsh` compiles with Tauri's NSIS 3.13; the registry writes weren't run here. The manual checks are still open.
