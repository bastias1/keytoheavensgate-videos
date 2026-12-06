<p align="center">
  <img src="docs/images/banner.png" alt="keytoheavensgate Videos — Short videos, straight into Discord." width="100%" />
</p>

<p align="center">
  A private web service where a small, closed group uploads Videos and shares them as unlisted Share Links that play inline in Discord.
</p>

---

## Overview

Heavensgate is built for fast, frictionless Video sharing among friends without hitting Discord's upload limits or paying for server-side transcoding.

- **Direct-to-storage uploads:** Browsers and the Desktop App upload straight to Cloudflare R2 via presigned URLs (up to **2 GB** per Video) with zero egress fees.
- **Discord-ready validation:** Before anything uploads, the browser inspects the MP4 header locally with `mp4box` to verify H.264 video, AAC audio, dimensions (64–3840 px), and size—and explains how to fix OBS settings if a file won't play inline in Discord.
- **Inline Discord Embeds:** Every Share Page server-renders Open Graph and Twitter Player meta tags so Discord draws an inline video player in chat (or a large thumbnail linking to the Share Page for Videos over 80 MB).
- **Invite-only access:** There is no self-registration. Admins create Users, reset passwords (signing them out everywhere), and manage Videos across the group.

---

## Functionality & Screenshots

### Your Videos

Signed-in Users land on **Your Videos**, where they can drag and drop an MP4 to upload, watch live upload progress (with cancel support), copy Share Links, or delete Videos they own. Thumbnails are captured automatically in the browser before upload, and each row shows duration, size, and upload time.

<p align="center">
  <img src="docs/images/your-videos.png" alt="Your Videos page with upload dropzone and Video list" width="100%" />
</p>

### Share Pages & Discord Embeds

Every uploaded Video receives an unlisted **Share Link** (`/v/<id>`) that anyone holding it can open without signing in. In a browser, the **Share Page** renders a minimal, custom-skinned Video.js player over a dimmed sky backdrop with a one-click **Copy link** button. When posted in Discord, the server-rendered meta tags produce a native **Embed** that plays right in chat.

<p align="center">
  <img src="docs/images/share-page.png" alt="Public Share Page displaying the custom Video.js player" width="100%" />
</p>

### Admin Panel

Admins have access to **Admin → Users** and **Admin → Videos**:

- **Users:** Create new Users with an initial password, generate a one-time replacement password (which immediately invalidates all active browser and Desktop App sessions), or remove a User along with all of their Videos and R2 objects.
- **Videos:** Browse every Video on the service, filter by User or date range, and delete any Video.

<p align="center">
  <img src="docs/images/admin.png" alt="Admin panel showing User management table" width="100%" />
</p>

### Windows Desktop App

The companion Windows **Desktop App** ([`bastias1/keytoheavensgate-video-desktop`](https://github.com/bastias1/keytoheavensgate-video-desktop)) adds **Send to Heavensgate** to the Windows right-click menu:

- Checks codecs and fetches current **Upload Limits** from `/api/desktop/limits` before uploading.
- Remuxes OBS `.mkv` recordings to `.mp4` locally using FFmpeg (stream copy with `+faststart`) so no server transcoding is needed.
- Uploads straight to R2 and copies the Share Link to your clipboard automatically.
- Opens **Your Videos** in your browser already signed in via a one-time hand-off token.

---

## Tech Stack & Architecture

| Layer | Technology |
| --- | --- |
| Framework | [Next.js 16](https://nextjs.org) (App Router, Turbopack), React 19, TypeScript |
| Styling & UI | Tailwind CSS v4, [shadcn/ui](https://ui.shadcn.com) (Base UI), Lucide icons, custom WebGL Sky shader, Gate Script display font |
| Video | [Video.js 10](https://videojs.org) (`@videojs/react`), `mp4box` for client-side MP4 inspection |
| Authentication | [Better Auth](https://www.better-auth.com) (username/password, admin, bearer tokens for Desktop App, one-time browser hand-off) |
| Database | [Neon Postgres](https://neon.tech) + [Drizzle ORM](https://orm.drizzle.team) (with in-memory PGlite for Vitest) |
| Media Storage | [Cloudflare R2](https://developers.cloudflare.com/r2/) via AWS S3 SDK presigned `PUT` URLs |

Key design decisions and domain terms are documented in the repository:

- [GLOSSARY.md](GLOSSARY.md) — Shared vocabulary across the web app, Desktop App, and Front Page.
- [docs/adr/](docs/adr/) — Architecture Decision Records covering R2 storage, H.264/AAC validation, Desktop App remuxing, the standalone Front Page, one-time browser sign-in hand-off, and dynamic Upload Limits.

---

## Local Development & Deployment

For environment variables, Neon migrations, Cloudflare R2 CORS setup, creating the first Admin, and deploying to Vercel, see **[DEPLOY.md](DEPLOY.md)**.
