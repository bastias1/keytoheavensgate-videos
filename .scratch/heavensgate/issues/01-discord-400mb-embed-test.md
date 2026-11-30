# 01: Discord 400 MB embed test

**What to build:** A throwaway check that a Share Page for a 400 MB OBS recording plays inline in Discord. This sets the real upload size cap before anything else is built. It also sets up the hosting everything else needs: the R2 bucket served on `videos-cdn.keytoheavensgate.me`, and a static page on Vercel at `videos.keytoheavensgate.me` carrying the spec's Share Page tags, which point at the uploaded file and a thumbnail.

**Blocked by:** None (can start immediately)

**Status:** ready-for-human

- [ ] R2 bucket exists and is public on the custom domain `videos-cdn.keytoheavensgate.me` (not `r2.dev`), with a CORS rule allowing PUT from `https://videos.keytoheavensgate.me`
- [ ] A ~400 MB H.264/AAC OBS MP4 and a JPEG thumbnail are uploaded with the correct content types; the MP4 URL plays and seeks in a browser
- [ ] A static test page with the spec's full Share Page tag set is live at `https://videos.keytoheavensgate.me` (Vercel, DNS-only CNAME in Cloudflare)
- [ ] Discord's embed debugger shows a video Embed for the page
- [ ] Posting the page in Discord plays the Video inline on desktop and on mobile
- [ ] Repeat with a ~45 MB file to confirm the baseline works
- [ ] Result recorded under `## Comments`: the largest size that played. If 400 MB failed, the spec's cap is updated to that size
- [ ] Throwaway page and test files removed afterwards

## Comments

**2026-11-30, branch `ticket-02-app-skeleton`: code support done, manual steps open.**

Built:
- `src/lib/share-tags.ts`: the spec's full Share Page tag set, with oversized dimensions halved. It is tested, and ticket 03's real Share Page should reuse it. The tags are rendered as `<meta>` elements, so they are in the initial HTML for every visitor. A request with a Discordbot user agent was checked locally.
- `/embed-test?key=<mp4 key>&thumb=<jpg key>&w=<width>&h=<height>`: a throwaway Share Page inside the app, built from `MEDIA_URL`. It's public, needs no login, and has no database access. This stands in for the "static page" because the app from ticket 02 occupies `videos.keytoheavensgate.me`.
- `npm run r2 -- cors | put <file> [key] | rm <key>...`: sets the PUT-only CORS rule for `APP_URL`, and uploads with the right Content-Type using multipart. The R2 dashboard caps uploads at about 300 MB, so 400 MB needs this. It also deletes the test files.

Manual runbook:
1. Cloudflare: create the R2 bucket. Connect the custom domain `videos-cdn.keytoheavensgate.me`, not `r2.dev`. Create an R2 API token (Object Read & Write on this bucket). Put `R2_*`, `APP_URL=https://videos.keytoheavensgate.me` and `MEDIA_URL` in `.env.local`.
2. Run `npm run r2 -- cors`.
3. Make the test files (OBS H.264/AAC, with `-movflags +faststart` if remuxing), about 400 MB and about 45 MB, plus a JPEG frame each at the Video's size.
4. Upload them with `npm run r2 -- put test-400.mp4`, `npm run r2 -- put test-400.jpg`, and the same for 45 MB. Check that the MP4 URL plays and seeks in a browser.
5. Deploy the app to Vercel at `videos.keytoheavensgate.me`, which is ticket 02's open step. Set `MEDIA_URL` there.
6. Check `https://videos.keytoheavensgate.me/embed-test?key=test-400.mp4&thumb=test-400.jpg&w=1920&h=1080` in https://discord.com/developers/embeds, then post it in Discord on desktop and mobile. Use `&v=2` to bust Discord's cache. Repeat with the 45 MB file.
7. Record the largest size that played here. If 400 MB failed, lower the cap in `spec.md`.
8. Clean up: `npm run r2 -- rm test-400.mp4 test-400.jpg test-45.mp4 test-45.jpg`, then delete `src/app/embed-test/`.
