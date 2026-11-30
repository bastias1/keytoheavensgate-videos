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
