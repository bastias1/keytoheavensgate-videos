# 03: Upload a Video, get a Share Link

**What to build:** A logged-in User picks an OBS MP4 on the dashboard. The browser checks it, makes a thumbnail and uploads it straight to R2 with a progress bar. The User then gets a Share Link with a copy button. Posted in Discord, the Share Link plays inline. Opened in a browser, it shows the title and a player. An unknown ID shows "Video not found".

**Blocked by:** 01 (size cap and R2 setup), 02 (app and login)

**Status:** ready-for-agent

- [x] Browser upload check (spec seam 3) refuses non-H.264/AAC MP4, Videos over 90 s, files over the cap and dimensions out of range, each with its human-readable reason (including the OBS fix)
- [x] Optional title, defaulting to the file name without extension, up to 100 characters
- [x] Thumbnail JPEG generated in the browser at about 1 s
- [x] Server Video rules (spec seam 1): Start upload returns an ID and signed PUT URLs locked to type and size; Confirm upload checks both objects and the size, then creates the Video. A mismatch or missing object cleans up and refuses
- [x] Upload goes direct to R2 with a progress bar; the Share Link appears with a copy button
- [x] `/v/<id>` renders the spec's full tag set server-side, with oversized dimensions halved; the body shows the title and `<video controls>` with the poster
- [x] Unknown ID gives a 404 "Video not found" page without Video tags
- [x] Tests: seam 1 (cap, Start/Confirm including failure paths, ID format), seam 2 (tag set, vertical Video, halved dimensions, 404), seam 3 (H.264 fixture accepted, HEVC fixture refused, overlong and oversize refused)
- [ ] Manual: a real OBS Video uploaded and its Share Link posted in Discord plays inline on desktop and mobile

## Comments

**2026-11-30, branch `ticket-02-app-skeleton`:**
- Built test-first at the three seams: 23 tests pass (`npm test`), plus tsc, eslint and `next build`. The fixtures in `test/fixtures/` are 1.5 s, 320×180 H.264/AAC and HEVC MP4s made with ffmpeg. The check reads only the MP4 header in 1 MB chunks: on a 3 MB moov-at-end file it read about 1 MB.
- The cap is 400,000,000 bytes, as the spec says. Ticket 01 has confirmed only about 20 MB in Discord so far, so lower `MAX_VIDEO_BYTES` in `src/lib/upload-check.ts` if 400 MB fails.
- Not verified live, because `.env.local` points at the production Neon branch and R2 bucket. To try it: run `npm run db:migrate` (adds the `video` table), then `npm run r2 -- cors`, upload on `localhost:3000`, and do the manual Discord check above.
- For ticket 06: `video.user_id` cascades on User delete, which drops the records but not the R2 objects, so Remove User must delete Videos through the rules first.
