# Spec: Heavensgate

**Status:** ready-for-agent

## Problem Statement

I record short game clips with OBS and want to share them with friends in Discord. Discord plays a video inline only when the link points at a playable file or at a page that describes one with the right meta tags. Uploading clips to Discord directly hits its attachment size limits. Hosting a raw file gives a bare, untitled Embed, and the link just downloads the file when opened in a browser. Services like oginstagram solve this for Instagram, but nothing does it for my own clips.

## Solution

Heavensgate is a small private web app at `videos.keytoheavensgate.me`:

- **Users:** a closed group of people with accounts, all created by an Admin.
- **Uploading:** a User uploads a Video (an H.264 MP4 up to 90 s and 400 MB) from the dashboard.
- **Sharing:** the User gets a Share Link to a Share Page. Pasted into Discord, it shows an Embed titled with the Video's title under the site name "Heavensgate", with a thumbnail and an inline player (Videos too large for Discord to play get a large thumbnail instead). Opened in a browser, it shows the same Video in a simple player page.
- **Managing:** Users manage their own Videos, and Admins manage Users and every Video.
- **Look:** the light, airy astrm.ca style.

See `GLOSSARY.md` for the vocabulary and `docs/adr/` for the decisions behind R2 storage and refusing non-H.264 uploads.

## User Stories

### Signing in and accounts

1. As a User, I want to log in with a username and password, so that only people I trust can upload.
2. As a visitor without an account, I want to find no way to sign up, so that the group stays closed.
3. As a User, I want to stay logged in across visits, so that uploading a Video stays quick.
4. As a User, I want to log out, so that I can leave a shared computer safely.
5. As a User, I want to change my password on a settings page, so that I can replace the password the Admin gave me.
6. As a User, I want a wrong password to show a plain error without saying whether the username exists, so that accounts can't be probed.
7. As the person setting Heavensgate up, I want to create the first Admin with a local command, so that no setup page is ever exposed on the internet.
8. As a visitor who isn't logged in, I want the dashboard, settings and admin pages to send me to the login page, so that private pages stay private.

### Uploading

9. As a User, I want an upload box on my dashboard where I can pick or drop a file, so that sharing a Video starts in one step.
10. As a User, I want to give a Video a title, defaulting to the file name, so that the Embed reads well in Discord.
11. As a User, I want an upload refused before it starts if the file isn't an H.264/AAC MP4, so that I don't wait for a Video Discord can't play.
12. As a User, I want the refusal to tell me how to fix it (switch OBS to H.264, or remux `.mkv` to `.mp4`), so that I know what to do next.
13. As a User, I want Videos longer than 90 seconds refused before upload, with the reason shown.
14. As a User, I want files larger than 400 MB refused before upload, with the reason shown.
15. As a User, I want a progress bar during upload, so that I know a large Video is still moving.
16. As a User, I want a thumbnail generated from the Video automatically, so that the Embed has a poster image without extra work.
17. As a User, I want the Share Link shown with a copy button as soon as the upload finishes, so that I can paste it straight into Discord.
18. As a User, I want a failed or cancelled upload to leave no half-made Video in my list, so that my list only shows working Videos.
19. As a User, I want uploading to work from my phone's browser too, so that I'm not tied to my PC.
20. As the operator, I want the server to enforce the 400 MB cap itself, so that a modified browser can't store bigger files.

### Sharing and the Share Page

21. As a User, I want each Video's Share Link to be short and unguessable, so that only people I send it to can find it.
22. As a Discord user, I want a posted Share Link to play the Video inline, so that I don't have to leave Discord.
23. As a Discord user, I want the Embed to show the site name "Heavensgate", the Video's title and a thumbnail, so that I know what I'm about to watch.
24. As a Discord user, I want vertical and horizontal Videos to keep their shape in the Embed, so that nothing is stretched or cropped.
25. As a Discord user, I want the Embed's accent bar in Heavensgate's sky blue, so that links are recognisable.
26. As a browser visitor, I want a Share Link to open a page with the title and a player, so that people outside Discord can watch too.
27. As a browser visitor, I want the Share Page to show no uploader name, date or view count, so that it reveals nothing about the User.
28. As anyone opening a Share Link for a deleted or unknown Video, I want a clear "Video not found" page, so that a dead link doesn't look like a bug.
29. As the operator, I want no public list or index of Videos, so that Share Links stay unlisted.

### Managing my Videos

30. As a User, I want to see all my Videos on the dashboard, newest first, with title, thumbnail and length, so that I can find one to share again.
31. As a User, I want a copy-link button on each Video in my list, so that re-sharing is one click.
32. As a User, I want to delete one of my Videos after confirming, so that I can take down something I no longer want shared.
33. As a User, I want a deleted Video's file and thumbnail removed immediately, so that it really is gone.
34. As a User, I want to see only my own Videos on the dashboard, so that other Users' Videos stay theirs.
35. As a User, I want to fix a mistake by deleting and re-uploading, so that there is no confusing edit flow while Discord caches old Embeds.

### Administration

36. As an Admin, I want to create a User with a username and an initial password, so that I can let a friend in.
37. As an Admin, I want to set a new password for a User who forgot theirs, since there is no email reset.
38. As an Admin, I want to remove a User, so that I can revoke access.
39. As an Admin, I want removing a User to delete all of their Videos, so that nothing is left online without an owner.
40. As an Admin, I want to see every User's Videos with their owner, so that I can moderate what is shared.
41. As an Admin, I want to delete any Video, so that I can take down something inappropriate.
42. As an Admin, I want to upload and manage my own Videos like any User, so that I don't need a second account.
43. As a User who is not an Admin, I want the admin page and admin actions to be refused, so that only Admins can manage Users.

### Look and feel

44. As a User, I want the app to look like astrm.ca (a sky-to-white gradient, a frosted-glass pill nav, thin large headings and glass cards), so that it feels polished.
45. As a User, I want body text dark enough to read comfortably, so that the airy style doesn't hurt legibility.
46. As a User on a phone, I want every page to fit the screen without sideways scrolling.
47. As a keyboard or screen-reader user, I want buttons, inputs and the player labelled and reachable, so that the app is usable without a mouse.

## Implementation Decisions

### Hosting and stack

- **App:** Next.js App Router in TypeScript, on Vercel's Hobby plan, served at `videos.keytoheavensgate.me`. That hostname is a DNS-only CNAME in Cloudflare, which already hosts the domain's DNS.
- **Database:** Neon Postgres for Users, sessions and Video records, accessed through Drizzle.
- **Files:** Video files and thumbnails live in a public Cloudflare R2 bucket on the custom domain `videos-cdn.keytoheavensgate.me` (ADR 0001). Never the `r2.dev` address.
- **UI:** Tailwind with shadcn/ui, themed light-only in the astrm.ca style with a sky-blue accent. There is no dark mode.

### Authentication and roles

- Better Auth with its username plugin (login by username, no email) and its admin plugin (role, create User, set password, remove User). Public sign-up is disabled.
- Two roles: User, and Admin (a User with extra powers).
- The first Admin is created by a local script, run against the production database, that prompts for a username and password.
- Every server action and route that changes data checks the session. Admin actions also check the role on the server, never only in the UI.

### Data model

- **Video** has: a public ID (10 random URL-safe characters, also the Share Link slug), owner User, title (up to 100 characters, defaulting to the file name without extension), width, height, duration in seconds, size in bytes, and created time. The file and thumbnail object keys are derived from the ID.
- A Video record exists only after its upload is confirmed. There is no pending state in the database.
- Removing a User deletes their Video records and their R2 objects.

### The server's Video rules

These form one module, the main test seam. It talks to Postgres and to a storage interface, which is R2 in production and a fake in tests. It does four things:

1. **Start upload:** given the session User and the file's size, width, height, duration and title, it checks the size is at most 400 MB (or the cap set in ticket 01) and returns a new ID plus two short-lived signed PUT URLs, one for the MP4 and one for the JPEG thumbnail. The file URL's signature locks `Content-Type: video/mp4` and the exact declared `Content-Length`.
2. **Confirm upload:** given the ID, it checks storage holds both objects and that the file's stored size matches the declared size. Then it creates the Video record owned by the User and returns the Share Link. On a mismatch or missing object, it deletes whatever arrived and refuses.
3. **Delete Video:** allowed for the owner or an Admin. It removes both R2 objects and the record.
4. **Remove User:** Admin only. It deletes all their Videos (as in rule 3), then the account.

Codec and duration are checked only in the browser (ADR 0002). The server trusts the declared width, height and duration for display only.

### Browser upload check

- **Input:** the selected file, read locally with mp4box.js.
- **Output:** either accepted, with width, height and duration, or refused, with a human-readable reason.
- **Accepts only:** an MP4 container with an H.264 (`avc1`) video track, AAC (`mp4a`) audio or no audio, a duration of 90 s or less, a size within the cap, and each side between 64 and 3840 px.
- **Thumbnail:** taken in the browser by seeking a `<video>` element to about 1 s (or the middle of shorter Videos) and drawing it onto a canvas as a JPEG.
- **Upload:** a direct PUT to R2 using the signed URLs, with progress shown. The Vercel function never receives the file, because its body limit is about 4.5 MB.

### Share Page

- The Share Page at `/v/<id>` is server-rendered, so every tag is in the initial HTML. That's required because Discord does not run JavaScript.
- **Tags:**
  - `og:site_name` "Heavensgate", `og:title` (the Video title), `og:type` `video.other`
  - `og:video`, `og:video:secure_url` and `twitter:player:stream`, all set to the HTTPS file URL on `videos-cdn.`
  - `og:video:type` `video/mp4`, plus `og:video:width` and `og:video:height`
  - `og:image` (the thumbnail URL) with its width and height
  - `twitter:card` `player`, plus `twitter:player:width` and `twitter:player:height`
  - `theme-color` set to the sky-blue accent
- **Too large for Discord:** above `MAX_EMBED_BYTES` (80 MB, `src/lib/share-tags.ts`) the `og:video*` and `twitter:player*` tags are left out and `twitter:card` is `summary_large_image`, so Discord shows a large thumbnail linking to the Share Page instead of no Embed. See `.scratch/discord-embeds/research.md`.
- **Oversized dimensions:** if either side is over 1920, the declared dimensions are halved before rendering, keeping the ratio, as FxEmbed does for Discord.
- **Same content for everyone:** every visitor gets the same HTML, including Discord's crawler. There is no user-agent sniffing.
- **Body:** the title and an HTML5 `<video controls>` with the thumbnail as poster.
- **Unknown or deleted ID:** a 404 "Video not found" page with no Video tags.
- **No dynamic Embed text:** Embed text never includes the uploader's username.

### R2 bucket

- A CORS rule on the bucket allows PUT from the `videos.` origin.
- Objects are stored with the correct content type, served with `Accept-Ranges` support (native to R2), and are never sent as `Content-Disposition: attachment`.

### Pages

- `/login`: the login form.
- `/`: dashboard with the upload box and your Videos list.
- `/settings`: change password.
- `/admin`: User management and all Videos.
- `/v/<id>`: the public Share Page.
- Only `/login` and `/v/<id>` are public.

### Configuration

Environment variables hold:

- the Neon connection string
- the Better Auth secret
- the R2 account ID, access key, secret and bucket name
- the public base URLs for the app and for `videos-cdn.`

## Testing Decisions

- Tests check behaviour through the three seams below, never internal helpers. A good test reads as a user-visible rule, for example "a non-owner cannot delete someone else's Video".
- Vitest is the test runner.
- **Seam 1, the server's Video rules.** Tested against an in-memory Postgres (PGlite) with the real Drizzle schema and a fake storage. Covers:
  - the size cap
  - Start and Confirm, including a size mismatch and a missing object
  - ID uniqueness and format
  - deletion by the owner, by an Admin, and refused for anyone else
  - User removal deleting that User's Videos and objects
  - closed sign-up, and refusal of admin actions for non-Admins
- **Seam 2, Share Page tags.** Render the page for a stored Video and assert the exact tag set and values, including vertical Videos and halved oversized dimensions. Also assert that an unknown ID gives a 404 page without Video tags.
- **Seam 3, browser upload check.** Feed it small committed fixture files (a 1–2 s H.264/AAC MP4 and a 1–2 s HEVC MP4, made once with ffmpeg) and synthetic oversize or overlong metadata. Assert the result is accepted or refused with the right reason.
- **Manual checks**, recorded in the tickets:
  - Discord playback on desktop and mobile
  - the look of the UI
  - a real 400 MB upload
- There is no prior art yet, since this is a new codebase.

## Out of Scope

- Converting videos on a server or in the browser (ADR 0002)
- Email, password reset by email, and public sign-up
- Storage quotas
- Cleaning up stray R2 objects from abandoned uploads (shortcut: negligible cost; add an R2 lifecycle rule if storage grows)
- View counts, analytics, comments and likes
- Editing a Video's title or file after upload
- Public galleries or Video listings
- Dark mode
- Discord bots and ShareX or CLI uploaders (the upload API could serve one later)
- Anything on `keytoheavensgate.me` or other subdomains

## Further Notes

- **Biggest unknown:** whether Discord plays a 400 MB Video from a Share Page. Ticket 01 tests this first, and the cap is lowered if it fails.
- **Discord caches Embeds for about 30 minutes.** Re-posting with `?v=2` refreshes one. Discord's embed debugger is at https://discord.com/developers/embeds.
- **The first play in Discord can be slow**, because Discord fetches the file before showing it.
- **Vercel Hobby is for non-commercial use only**, which fits a personal project.
- **The free-tier limits quoted for Vercel, Neon and R2 are approximate** and should be checked when setting up accounts.
