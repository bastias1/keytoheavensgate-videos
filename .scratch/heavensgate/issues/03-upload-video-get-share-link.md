# 03: Upload a Video, get a Share Link

**What to build:** A logged-in User picks an OBS MP4 on the dashboard. The browser checks it, makes a thumbnail and uploads it straight to R2 with a progress bar. The User then gets a Share Link with a copy button. Posted in Discord, the Share Link plays inline. Opened in a browser, it shows the title and a player. An unknown ID shows "Video not found".

**Blocked by:** 01 (size cap and R2 setup), 02 (app and login)

**Status:** ready-for-agent

- [ ] Browser upload check (spec seam 3) refuses non-H.264/AAC MP4, Videos over 90 s, files over the cap and dimensions out of range, each with its human-readable reason (including the OBS fix)
- [ ] Optional title, defaulting to the file name without extension, up to 100 characters
- [ ] Thumbnail JPEG generated in the browser at about 1 s
- [ ] Server Video rules (spec seam 1): Start upload returns an ID and signed PUT URLs locked to type and size; Confirm upload checks both objects and the size, then creates the Video. A mismatch or missing object cleans up and refuses
- [ ] Upload goes direct to R2 with a progress bar; the Share Link appears with a copy button
- [ ] `/v/<id>` renders the spec's full tag set server-side, with oversized dimensions halved; the body shows the title and `<video controls>` with the poster
- [ ] Unknown ID gives a 404 "Video not found" page without Video tags
- [ ] Tests: seam 1 (cap, Start/Confirm including failure paths, ID format), seam 2 (tag set, vertical Video, halved dimensions, 404), seam 3 (H.264 fixture accepted, HEVC fixture refused, overlong and oversize refused)
- [ ] Manual: a real OBS Video uploaded and its Share Link posted in Discord plays inline on desktop and mobile
