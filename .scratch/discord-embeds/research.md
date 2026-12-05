# Why large Videos don't play inline in Discord, and what we can do about it

Researched 2026-12-04. Discord says its link-preview behaviour "is subject to change" ([Discord docs, Link Previews](https://docs.discord.com/developers/link-previews/overview)). Re-check the numbers below before relying on them.

## TL;DR

- **Discord has no setting for this, and the site can't raise the limit.** Discord's own docs give two rules: Discord fetches and "measures" the video file itself, and "the whole fetch, including measuring your images and video, must finish within 10 seconds", or no preview appears ([overview.mdx L41-49, L136](https://github.com/discord/discord-api-docs/blob/bb6484953b729f0ce67e80caa5509e9ec25796ae/developers/link-previews/overview.mdx#L41-L49)). A Discord engineer confirmed in May 2024 that "we just give up under most circumstances if the video is too large", instead of reading only part of the file ([jhgg on Clybius's gist](https://gist.github.com/Clybius/103bdf0ebde254c348e38f023191f494)). Discord publishes **no** byte, duration or bitrate number for `og:video`.
- **The observed limit is about 100 MB, and it is soft.**
  - Embeds have failed from about 96 MB, so one bot defaults to 80 MB ([vjancik/discord-file-server, 2026](https://github.com/vjancik/discord-file-server/blob/main/docs/embed-video.md)).
  - A 42 MB video embeds and a ~500 MB one does not ([FxEmbed #1334, May 2025](https://github.com/FxEmbed/FxEmbed/issues/1334)).
  - Our own ~20 MB tests play ([ticket 01](../heavensgate/issues/01-discord-400mb-embed-test.md)).
  - No source points to a duration limit. Length matters only because it makes the file bigger.
- **The only workaround that works for any source size is to point `og:video` at a smaller file.** Keep a second "embed" MP4 under about 50 MB (H.264/AAC, 720p, faststart) next to the original. The Share Page keeps playing the original. HLS/DASH, iframe players (`twitter:player`), oEmbed `html` and Component Embeds don't get around the limit (details below).
- **Minimal plan:**
  1. **Now, about 10 lines:** when `video.size` is over a threshold, the Share Page leaves out the video tags and sends a large-image card instead. Discord then shows the title and thumbnail and links to the page, instead of no Embed or a broken one.
  2. **Later:** have the Desktop App, which already ships FFmpeg, make and upload an Embed rendition. `og:video` points at it when it exists.

## What the app does today

- `src/lib/share-tags.ts` emits these tags:
  - `og:video`, `og:video:secure_url` and `twitter:player:stream`, all pointing straight at the original R2 MP4
  - `og:video:type` = `video/mp4`, with width and height halved when a side is over 1920
  - `og:image` plus its width and height, `og:type` = `video.other`, and `twitter:card` = `player`
- `src/app/v/[id]/page.tsx` renders those tags for every visitor. `findVideo` already returns `size` and `duration` (`src/db/schema.ts`, columns `size` and `duration`).
- The R2 custom domain serves `video/mp4`, answers Range requests with 206 and sends no `Content-Disposition` ([ticket 01 comments, 2026-11-30](../heavensgate/issues/01-discord-400mb-embed-test.md)). Those are the right headers. The headers are not the problem.
- **OBS writes the `moov` box at the end of the file** (`src/lib/upload-check.ts:58`). So MP4s uploaded from the website are generally *not* faststart. Only `.mkv` files remuxed by the Desktop App get `-movflags +faststart` ([.scratch/desktop-app/spec.md:129](../desktop-app/spec.md)).

## 1. What causes large Videos not to embed

### What Discord officially documents

The source is Discord's Link Previews page, first published 2026-10-06 ([changelog, "Component Embeds and Link Preview Docs", Oct 5 2026](https://github.com/discord/discord-api-docs/blob/bb6484953b729f0ce67e80caa5509e9ec25796ae/developers/change-log.mdx); [commit 2d337db](https://github.com/discord/discord-api-docs/commit/2d337db)).

- **Page fetch.** Discord makes "a single `GET` request" and requires:
  - a 2xx response
  - `text/html`, not served as an attachment
  - at most 5 redirects
  - "At most 50 MB of data returned"
  - "The whole fetch, including measuring your images and video, must finish within 10 seconds"

  ([overview.mdx L41-49](https://github.com/discord/discord-api-docs/blob/bb6484953b729f0ce67e80caa5509e9ec25796ae/developers/link-previews/overview.mdx#L41-L49))
- **Video.**
  - The file must be `.mp4`, `.webm` or `.mov`, linked "directly", over `https`.
  - `og:image` is required.
  - "Discord measures the file to size the player". Declared width and height are optional. If the file can't be measured *and* no dimensions are declared, the video is dropped.

  ([overview.mdx L129-136](https://github.com/discord/discord-api-docs/blob/bb6484953b729f0ce67e80caa5509e9ec25796ae/developers/link-previews/overview.mdx#L129-L136))
- **Media types.** `og:video:type` and `twitter:player:stream:content_type` accept "Only `video/mp4`, `video/webm`, and `video/quicktime`" ([overview.mdx L74](https://github.com/discord/discord-api-docs/blob/bb6484953b729f0ce67e80caa5509e9ec25796ae/developers/link-previews/overview.mdx#L74)).
- **Discord re-serves the video.** The embed's video object has a `proxy_url`, "a proxied url of the video" ([message.mdx L546-558](https://github.com/discord/discord-api-docs/blob/bb6484953b729f0ce67e80caa5509e9ec25796ae/developers/resources/message.mdx#L546-L558)). This matches the community explanation that "Discordbot has to cache the video to serve it to users", which is also why the first play is slow (ThatStella7922, May 1 2024, [gist comments](https://gist.github.com/Clybius/103bdf0ebde254c348e38f023191f494)).
- **Caching.** Discord caches previews for about 30 minutes, and `?v=2` busts the cache ([overview.mdx L227-231](https://github.com/discord/discord-api-docs/blob/bb6484953b729f0ce67e80caa5509e9ec25796ae/developers/link-previews/overview.mdx#L227-L231)).
- **No size, duration or bitrate limit for `og:video` is documented anywhere** in the Link Previews or Component Embeds pages. I searched the whole `discord-api-docs` repo at `bb64849` (2026-12-04).

### What Discord staff have said (first-party, but not documentation)

- jhgg (Jake Heinz, a Discord engineer) commented on 2024-05-01 that:
  - "Right now, we just give up under most circumstances if the video is too large, rather than looking at a subset of the video data to calculate enough metadata to render an embed."
  - "We have added this to the backlog".

  He also called the og-tag page trick "the exploit" and said it "shouldn't need to exist" ([gist comments](https://gist.github.com/Clybius/103bdf0ebde254c348e38f023191f494)).
- I found no later Discord statement that this was fixed.

### What open-source projects observe (empirical, not from Discord)

| Source | Date | Observation |
|---|---|---|
| [FxEmbed issue #1334](https://github.com/FxEmbed/FxEmbed/issues/1334) | 2025-05-18, still open | 30 s 4K video at 42 MB embeds; a 5:30 video at ~500 MB gets *no embed at all*. The reporter guesses "a 100MB or so limit". Maintainer dangeredwolf (2025-05-22): "Discord didn't previously have any discernible limit as I've seen people embed entire movies." That means the limit is new or was tightened sometime before 2025-05. |
| [vjancik/discord-file-server `docs/embed-video.md`](https://github.com/vjancik/discord-file-server/blob/main/docs/embed-video.md) | figures "validated … 2026-07", probes "smoke-tested 2026-11" | `EMBED_SIZE_LIMIT` defaults to 80 MB: "the nominal ~100MB is soft and observed failing as low as 96MB". Over the limit it serves a thumbnail card instead of player tags. Claims Discord "caches the failure (the link stays embedless even after metadata changes — one shot)". The value is configurable via env because "Discord changes this number". |
| [Codec Wiki, "Embedding the Un-Embeddable"](https://codecs.wiki/blog/embedding-the-un-embeddable) | 2023-10-29 | **Direct** video links (the shared URL *is* the MP4) had a 50 MiB limit. The og-tag page trick then had "no maximum size" (example: 567 MB). **Outdated:** the 2025-2026 reports above contradict the "no maximum" part. |
| [Clybius gist](https://gist.github.com/Clybius/103bdf0ebde254c348e38f023191f494) | 2022-06 to 2024-05 | The same og-tag page trick: a 59-minute 1080p video over 100 MB embedded in 2022. Superseded, as above. |
| [Discord support community post "Embed videos larger than 100MB in size"](https://support.discord.com/hc/en-us/community/posts/10859755412759-Embed-videos-larger-than-100MB-in-size) | unknown | **Unconfirmed:** the page returned HTTP 403, so I couldn't read it. Search snippets say videos under 100 MB embed with a player and larger ones show only as a downloadable file. |
| This app ([ticket 01](../heavensgate/issues/01-discord-400mb-embed-test.md)) | 2026-11-30 | 19.6 MB / 20 s and 20.3 MB / 10.5 s, both 1080p faststart, play on desktop and mobile. The 400 MB test was never run. |

### Answer

- **Most likely cause: file size, through Discord's fetch.**
  - Discord downloads the file to measure and cache it, and gives up on "too large" files (jhgg, 2024).
  - The whole unfurl has a 10-second budget (docs, 2026).
  - Observed working sizes go up to about 80–96 MB; failures appear from about 96 MB, and certainly by 500 MB.
- **Unconfirmed:** whether the cut-off is a fixed byte cap near 100 MB or the 10 s budget. 100 MB in 10 s is about 80 Mbit/s, so the two would look the same. Either way, the site can't change it.
- **Unconfirmed:** whether the docs' "50 MB of data returned" covers the video download or only the page. Videos of about 80 MB embed through a page, so it most likely means the page response. It matches Codec Wiki's 50 MiB figure for direct video links, where the shared URL *is* the response.
- **Duration and bitrate:** no source shows a separate duration or bitrate limit. Length matters only because it makes the file bigger.
- **Faststart (`moov` position):** not documented by Discord, and **unconfirmed** either way. Since Discord "give[s] up … rather than looking at a subset", faststart probably does not raise the cap. It is still cheap and makes measuring easier, and Discord can't render a file it fails to measure ("If the file cannot be measured … the video is dropped").
- **Range, Content-Length, Content-Type:**
  - Discord's docs require only the formats and media types listed above.
  - R2 already sends `video/mp4`, answers 206 and sends no attachment disposition.
  - No source says Discord needs HEAD or Range. Cloudflare Media Transformations does need them, but that's a different product ([Cloudflare docs](https://developers.cloudflare.com/stream/transform-videos/)).
- **The failure seems to stick:** one project reports the failure is cached ([vjancik](https://github.com/vjancik/discord-file-server/blob/main/docs/embed-video.md); unconfirmed by Discord). So a too-big Video posted once may stay without an Embed for that URL until the roughly 30-minute cache expires, and possibly longer.

## 2. Can the site raise the limit?

**No.**
- Discord documents no tag, header or setting that changes how much it downloads.
- The 10 s budget and the "give up if too large" behaviour are on Discord's side (docs and jhgg, above).
- Discord says it would rather "do the right thing" and read only part of the file (jhgg, 2024-05-01), but nothing shows that has shipped.

The only levers the site has:
- **Make the file Discord fetches smaller.**
- **Answer fast.** The page render, the thumbnail and the video download all share the 10 s.
  - We already declare `og:image:width` and `og:image:height`, so Discord doesn't fetch the image to measure it ([overview.mdx L117](https://github.com/discord/discord-api-docs/blob/bb6484953b729f0ce67e80caa5509e9ec25796ae/developers/link-previews/overview.mdx#L117)).
  - Unconfirmed: warming Cloudflare's cache for the file might add a few MB at the margin. It isn't worth building.

## 3. Workarounds

| Option | Works? | Evidence | Cost for this app |
|---|---|---|---|
| **Embed rendition**: a second, smaller MP4 (H.264/AAC, e.g. ≤1280 px on the long side, faststart, ≤ ~50 MB) used for `og:video` and `twitter:player:stream`. The Share Page `<video>` keeps the original. | **Yes**, as long as the rendition stays under the observed limit. Discord plays its own proxied copy anyway (`proxy_url`), so the Discord viewer only ever sees the rendition. | This is the standard approach: FxEmbed picks or transcodes a smaller variant when a platform has a size cap. Today it does so for Telegram (20 MiB, [tiktok/processor.ts L568-575](https://github.com/FxEmbed/FxEmbed/blob/441fbf0819c347d68c1947357b0a967556335a1c/packages/atmosphere/src/providers/tiktok/processor.ts#L568-L575); 30 MB estimate, [helpers/media.ts L93-104](https://github.com/FxEmbed/FxEmbed/blob/441fbf0819c347d68c1947357b0a967556335a1c/packages/atmosphere/src/helpers/media.ts#L93-L104)). It also has a "KitchenSink" video transcoder experiment, currently at 0% ([experiments.ts L54-58](https://github.com/FxEmbed/FxEmbed/blob/441fbf0819c347d68c1947357b0a967556335a1c/src/experiments.ts#L54-L58)). For Discord, FxEmbed and vxtwitter both still pick the *highest*-bitrate non-HEVC variant ([media.ts L104-106](https://github.com/FxEmbed/FxEmbed/blob/441fbf0819c347d68c1947357b0a967556335a1c/packages/atmosphere/src/helpers/media.ts#L104-L106); [vxApi.py L31-37](https://github.com/dylanpdx/BetterTwitFix/blob/2b0d5b8daa0bd047aeec7a50f824a3972719db61/vxApi.py#L31-L37)). That's why huge tweets fail for them too (#1334). | Needs an encode. Server-side FFmpeg was rejected in ADR 0002, and ffmpeg.wasm is "too slow for 2 GB files". **The Desktop App already downloads a pinned FFmpeg** (ADR 0003, ticket 06), so it can encode on the User's PC and upload a second object. Costs: R2 storage (small), a minute or more of the User's CPU, and a new key per Video. Web uploads would have no rendition; see the fallback row. Bitrate budget: 50 MB ≈ 400 Mbit. That is ~6.5 Mbit/s for 60 s (fine) but ~0.67 Mbit/s for 10 min (poor). So long Videos should get a trimmed clip (next row). |
| **Short preview clip** (e.g. the first 60–120 s) as the Embed rendition | **Yes**, same mechanism as above. | Same as above. | Same as above, and Discord viewers see only the start of the Video. Discord shows no description on video embeds ([vjancik](https://github.com/vjancik/discord-file-server/blob/main/docs/embed-video.md); the docs' video layout is "with no description", [overview.mdx L100](https://github.com/discord/discord-api-docs/blob/bb6484953b729f0ce67e80caa5509e9ec25796ae/developers/link-previews/overview.mdx#L100)). So the cue that it's a preview would have to go in the title. |
| **Cloudflare Media Transformations** (`/cdn-cgi/media/...` resize or trim on the fly from R2) | **No** for the files that matter. | "Input video must be less than 100MB", input at most 10 min, output `duration` at most 60 s ([Cloudflare docs](https://developers.cloudflare.com/stream/transform-videos/)). | It only works on files that already embed. It could replace the browser-drawn thumbnail, but that's unrelated. |
| **Thumbnail + link fallback** (no video tags over a threshold; `twitter:card` = `summary_large_image`) | **Yes**, as a fallback. Discord shows title, image and site name, and the title links to the Share Page. | Discord documents this layout ([overview.mdx L92](https://github.com/discord/discord-api-docs/blob/bb6484953b729f0ce67e80caa5509e9ec25796ae/developers/link-previews/overview.mdx#L92)). vjancik does exactly this over 80 MB ([embed-video.md](https://github.com/vjancik/discord-file-server/blob/main/docs/embed-video.md)). | About 10 lines (see §4). It isn't an inline player, but it beats no Embed at all. It also avoids the reported cached "one shot" failure. |
| **HLS / DASH** (`.m3u8` / `.mpd` in `og:video`) | **No.** | Only `video/mp4`, `video/webm` and `video/quicktime`, and only `.mp4`, `.webm` and `.mov` files ([overview.mdx L74, L131](https://github.com/discord/discord-api-docs/blob/bb6484953b729f0ce67e80caa5509e9ec25796ae/developers/link-previews/overview.mdx#L74)). | Not applicable. |
| **iframe player** (`twitter:player` page URL) or **oEmbed `html`** | **No.** | Discord's tag table lists only `twitter:player:stream`, `:width` and `:height`, not `twitter:player`. For oEmbed, "`html`, `url`, `width`, `height`, and `cache_age` are ignored" ([overview.mdx L72-80, L176](https://github.com/discord/discord-api-docs/blob/bb6484953b729f0ce67e80caa5509e9ec25796ae/developers/link-previews/overview.mdx#L72-L80)). Discord renders iframe players only for its own allow-listed providers, such as YouTube. That part is from general knowledge and unconfirmed here. | Not applicable. |
| **Component Embeds** (`discord:component-embed` JSON with a Media Gallery video) | **Unconfirmed, probably no.** | The video is still "fetch[ed]" by Discord, which fills in its size, and "The whole fetch, including every image in the payload, must finish within 10 seconds". A gallery video "does not autoplay" ([component-embeds.mdx L21, L122](https://github.com/discord/discord-api-docs/blob/bb6484953b729f0ce67e80caa5509e9ec25796ae/developers/link-previews/component-embeds.mdx#L21)). FxEmbed ships it at 0% ([experiments.ts L79-83](https://github.com/FxEmbed/FxEmbed/blob/441fbf0819c347d68c1947357b0a967556335a1c/src/experiments.ts#L79-L83)). | Not worth it for this problem. |
| **Faststart** (`moov` before `mdat`) | **Unconfirmed** as a way past the size limit. It is good practice. | Discord doesn't document it. jhgg says Discord doesn't read a subset today. | Free in the Desktop App: `-c copy -movflags +faststart`, the same as the `.mkv` remux. It would also make the Share Page start playing sooner in browsers. It can't be done for 2 GB web uploads (ADR 0002). |
| **Correct headers** (Content-Type, Content-Length, Accept-Ranges, no attachment disposition) | Required, and **already correct**. | [Ticket 01 comments](../heavensgate/issues/01-discord-400mb-embed-test.md); [overview.mdx L46](https://github.com/discord/discord-api-docs/blob/bb6484953b729f0ce67e80caa5509e9ec25796ae/developers/link-previews/overview.mdx#L46). | None. |
| **Upload the Video to Discord itself** | Not a site-side option. | Discord attachment caps depend on the plan. I didn't fetch the support article (support.discord.com returns 403 to automated fetches). | Not applicable. |

## 4. Recommendation for this app

**Step 1: stop sending player tags Discord will reject.** This is small and can ship now.
- In `src/lib/share-tags.ts`, add `size` to `SharedVideo`. When `size > EMBED_MAX_BYTES`, leave out the `og:video*` and `twitter:player*` tags and set `twitter:card` to `summary_large_image`. Keep `og:type` `video.other`, the `og:image` tags, the title, the site name and `theme-color`.
- Pass `size` from `src/app/v/[id]/page.tsx`. `findVideo` already returns it.
- Add the threshold case to `src/lib/share-tags.test.ts`.
- **Threshold:** about 50 MB is conservative and matches the docs' 50 MB figure. 80 MB is what vjancik runs with.
- **Optional:** add a test file of about 90 MB to ticket 01 before choosing the threshold.
- Result: big Videos show a large thumbnail card linking to the Share Page, instead of nothing.

**Step 2: inline playback for any size.** This is a larger feature and would need its own spec or ADR.
- **The rendition:**
  - The Desktop App's FFmpeg makes an Embed rendition at `videos/<id>/embed.mp4`, or whatever `fileKey` uses next to it.
  - Long side at most 1280, H.264 high profile, AAC 128k, faststart.
  - Bitrate is aimed at about 45 MB. Videos too long for a decent bitrate are trimmed to the first ~60–90 s.
- **Upload:** the app uploads the rendition as a second object in the same `start`/`finish` flow. A nullable column such as `embedSize` records that it exists.
- **Share Page tags:**
  - if a rendition exists, `og:video` points at it
  - otherwise, if the original is under the threshold, `og:video` points at the original
  - otherwise, the Step 1 card
- **Also:** have the Desktop App remux plain MP4s with `+faststart`, as it already does for `.mkv`. It's free and helps browsers.
- **What doesn't help:** HLS, iframe players, oEmbed, Component Embeds and Cloudflare Media Transformations.

**Verify any change** with Discord's [Embed Debugger](https://discord.com/developers/embeds) and a `?v=N` cache-buster ([overview.mdx L229-231](https://github.com/discord/discord-api-docs/blob/bb6484953b729f0ce67e80caa5509e9ec25796ae/developers/link-previews/overview.mdx#L229-L231)).

## Open questions (not confirmable from primary sources)

- The exact cut-off, and whether it's measured in bytes or in time. The best evidence is about 96–100 MB, soft, as of 2026-07.
- Whether faststart or a fast CDN response moves the cut-off.
- Whether Discord caches a failed video unfurl beyond the ~30-minute preview cache. Only vjancik claims so.

## Sources

**Discord (first party)**
- Discord Developer Docs, Link Previews overview: https://docs.discord.com/developers/link-previews/overview. Source at https://github.com/discord/discord-api-docs/blob/bb6484953b729f0ce67e80caa5509e9ec25796ae/developers/link-previews/overview.mdx (first published in commit 2d337db, 2026-10-06; audio added in 288cc89, 2026-11-23).
- Discord Developer Docs, Component Embeds: https://github.com/discord/discord-api-docs/blob/bb6484953b729f0ce67e80caa5509e9ec25796ae/developers/link-previews/component-embeds.mdx
- Discord Developer Docs, Embed Video Structure (`proxy_url`): https://github.com/discord/discord-api-docs/blob/bb6484953b729f0ce67e80caa5509e9ec25796ae/developers/resources/message.mdx#L546-L558
- Discord Developer changelog, 2026-10-05 entry: https://github.com/discord/discord-api-docs/blob/bb6484953b729f0ce67e80caa5509e9ec25796ae/developers/change-log.mdx
- Discord Embed Debugger: https://discord.com/developers/embeds
- Discord blog, "Modernizing the video playback experience at Discord" (2026-11-02). It covers only the client player, with nothing on unfurl limits: https://discord.com/blog/modernizing-the-video-playback-experience-at-discord
- jhgg (Discord engineer), comment of 2024-05-01 on https://gist.github.com/Clybius/103bdf0ebde254c348e38f023191f494

**Open-source projects**
- FxEmbed at commit 441fbf0 (2026-12-04): https://github.com/FxEmbed/FxEmbed/blob/441fbf0819c347d68c1947357b0a967556335a1c/src/render/video.ts#L20-L35 (dimension halving), `packages/atmosphere/src/helpers/media.ts` L93-106, `packages/atmosphere/src/providers/tiktok/processor.ts` L568-575, `src/experiments.ts` L39-43, L54-58 and L79-83.
- FxEmbed issue #1334, "Much larger videos block the creation of a Twitter embed on Discord" (2025-05-18, open): https://github.com/FxEmbed/FxEmbed/issues/1334
- BetterTwitFix (vxtwitter) at 2b0d5b8, variant choice: https://github.com/dylanpdx/BetterTwitFix/blob/2b0d5b8daa0bd047aeec7a50f824a3972719db61/vxApi.py#L31-L37
- vjancik/discord-file-server, embed-video.md: https://github.com/vjancik/discord-file-server/blob/main/docs/embed-video.md
- InstaFix (checked at d339ea4, 2025-02-01; no size handling for Discord): https://github.com/Wikidepia/InstaFix

**Community write-ups (secondary, dated)**
- Codec Wiki, "Embedding the Un-Embeddable" (2023-10-29): https://codecs.wiki/blog/embedding-the-un-embeddable
- Clybius, "Embed AV1/No File Size Capped Videos in Discord" gist (2022-06): https://gist.github.com/Clybius/103bdf0ebde254c348e38f023191f494
- Discord support community post (not readable, HTTP 403): https://support.discord.com/hc/en-us/community/posts/10859755412759-Embed-videos-larger-than-100MB-in-size

**Specs and other vendors**
- The Open Graph protocol: https://ogp.me/. It defines `og:video` as "A URL to a video file". Its structured properties mirror `og:image`. It says nothing about size or streaming.
- Cloudflare Media Transformations: https://developers.cloudflare.com/stream/transform-videos/

**This repo**
- `src/lib/share-tags.ts`, `src/app/v/[id]/page.tsx`, `src/lib/upload-check.ts:58`, `src/db/schema.ts`
- `.scratch/heavensgate/issues/01-discord-400mb-embed-test.md`
- `docs/adr/0002-refuse-non-h264-uploads.md`
