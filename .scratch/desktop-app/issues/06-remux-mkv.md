# 06: Send an .mkv (remux with FFmpeg)

**What to build:** "Send to Heavensgate" also appears on `.mkv` files. The first `.mkv` downloads a pinned FFmpeg build and checks its hash. Each `.mkv` is then remuxed to a temporary `.mp4` with faststart, which goes through the same checks and upload as an MP4. Spec stories 20, 21, "Remuxing `.mkv`".

**Blocked by:** 04

**Status:** ready-for-agent

- [ ] Installer hooks add and remove the same menu entry for `.mkv`
- [ ] Pinned FFmpeg release URL and SHA-256 in the Rust source; downloaded to `%LOCALAPPDATA%\Heavensgate\ffmpeg\` with a progress state; a mismatch deletes it and refuses with a message; the hash is checked again before each run
- [ ] Remux: `-map 0:v:0 -map 0:a:0? -c copy -movflags +faststart` into `%TEMP%`; the temporary file is deleted after success or failure
- [ ] HEVC inside an `.mkv` is refused by the normal check after the remux
- [ ] Tests (Rust): hash check (match, mismatch, missing file) and the FFmpeg arguments
- [ ] Manual: an OBS `.mkv` uploads and plays in Discord; a second `.mkv` doesn't download FFmpeg again
