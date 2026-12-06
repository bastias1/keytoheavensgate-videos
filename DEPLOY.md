# Development & Deployment Guide

This guide covers running **Heavensgate** locally and deploying it to production on **Vercel**, **Neon Postgres**, and **Cloudflare R2**.

---

## Architecture overview

Heavensgate splits web hosting and media delivery by design (see [ADR 0001](docs/adr/0001-video-files-on-r2-app-on-vercel.md)):

- **Web app (Vercel + Next.js 16):** Handles authentication, Your Videos, Share Pages (with Discord Embed meta tags), Admin pages, and Desktop App API routes.
- **Database (Neon Postgres + Drizzle ORM):** Stores Users, sessions, and Video metadata (`id`, owner, title, dimensions, duration, size).
- **Object storage (Cloudflare R2):** Stores Video files (`<id>/video.mp4`), thumbnails (`<id>/thumb.jpg`), and optionally the Windows Desktop App installer (`desktop/Heavensgate-Setup-<version>.exe`). Browsers and the Desktop App upload straight to R2 using presigned `PUT` URLs so large files (up to 2 GB) never pass through Vercel functions.

---

## Prerequisites

- **Node.js** 20+ and **npm**
- A **[Neon](https://neon.tech)** Postgres database (for local dev and/or production)
- A **[Cloudflare R2](https://developers.cloudflare.com/r2/)** bucket with a public custom domain
- A **[Vercel](https://vercel.com)** account (for production hosting)

---

## Local development

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env.local` and fill in your values:

```bash
cp .env.example .env.local
```

> If your Neon project is already linked via `neon.ts`, you can populate the Neon database variables automatically with `neon env pull` (and create an auto-expiring 7-day dev branch with `neon checkout <branch>`).

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | Yes | Neon pooled Postgres connection string used by the app at runtime. |
| `DATABASE_URL_UNPOOLED` | Yes | Neon direct (unpooled) Postgres connection string used by `drizzle-kit migrate`. |
| `BETTER_AUTH_SECRET` | Yes | High-entropy random secret for signing sessions (e.g. `npx auth secret`). |
| `BETTER_AUTH_URL` | Yes | Public origin of the app (`http://localhost:3000` locally). |
| `R2_ACCOUNT_ID` | Yes | Your Cloudflare account ID. |
| `R2_ACCESS_KEY_ID` | Yes | Cloudflare R2 S3 API access key ID (Object Read & Write). |
| `R2_SECRET_ACCESS_KEY` | Yes | Cloudflare R2 S3 API secret access key. |
| `R2_BUCKET` | Yes | Name of your R2 bucket (e.g. `videos-cdn`). |
| `R2_JURISDICTION` | No | Set only if the bucket uses a jurisdiction (e.g. `eu` or `us`); routes S3 calls to `<account>.<jurisdiction>.r2.cloudflarestorage.com`. |
| `APP_URL` | Yes | Public URL of the web app (used by the R2 CORS helper). |
| `MEDIA_URL` | Yes | Public custom domain serving files from the R2 bucket (e.g. `https://videos-cdn.example.com`). |

### 3. Run database migrations

Apply the Drizzle migrations against `DATABASE_URL_UNPOOLED`:

```bash
npm run db:migrate
```

### 4. Configure R2 CORS

Allow direct browser `PUT` uploads from `APP_URL` and `http://localhost:3000`:

```bash
npm run r2 -- cors
```

### 5. Create an Admin account

Heavensgate has **no self-registration** — accounts are created only by an Admin. Bootstrap the first Admin in your database:

```bash
npm run create-admin
```

The prompt asks for a username and a password (8+ characters, hidden while typing).

### 6. Start the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and sign in with your Admin credentials.

### Useful development commands

| Command | Purpose |
| --- | --- |
| `npm test` | Run the Vitest suite against a throwaway in-memory PGlite database (no database setup required). |
| `npm run lint` | Run ESLint. |
| `npm run build` | Build the production Next.js bundle. |
| `npm run db:generate` | Generate a new Drizzle SQL migration after editing `src/db/schema.ts`. |
| `npm run db:migrate` | Apply pending migrations to `DATABASE_URL_UNPOOLED`. |
| `npm run r2 -- cors` | Set the R2 bucket's `PUT` CORS rule for `APP_URL` and `http://localhost:3000`. |
| `npm run r2 -- put <file> [key]` | Multipart-upload a `.mp4`, `.jpg`, or `.exe` to R2 with the right `Content-Type`. |
| `npm run r2 -- rm <key>...` | Delete one or more objects from R2. |

---

## Deploying to production

### 1. Set up Neon Postgres

1. Create a Neon project and database.
2. Copy both the **pooled** connection string (`DATABASE_URL`) and the **direct** connection string (`DATABASE_URL_UNPOOLED`).
3. Apply migrations to your production database (locally with `DATABASE_URL_UNPOOLED` pointing at production, or in CI):

   ```bash
   npm run db:migrate
   ```

### 2. Set up Cloudflare R2 & DNS

1. Keep your domain's DNS on **Cloudflare** (required for R2 custom domains).
2. Create an R2 bucket (for example, `videos-cdn`).
3. Attach a **Custom Domain** to the bucket on a **first-level subdomain** (for example, `videos-cdn.yourdomain.com`). Cloudflare's free SSL certificate only covers first-level subdomains.
4. Create an **R2 API Token** with **Object Read & Write** permissions scoped to that bucket, and save `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, and `R2_SECRET_ACCESS_KEY`.
5. Run the CORS helper with `APP_URL` set to your production web app URL so browser uploads are permitted:

   ```bash
   npm run r2 -- cors
   ```

6. Add a **DNS-only** `CNAME` record for your web app subdomain (for example, `videos.yourdomain.com`) pointing to Vercel.

> **Note:** The bare domain (`yourdomain.com`) is intentionally kept separate from this app as a standalone Front Page project (see [ADR 0004](docs/adr/0004-front-page-outside-the-app.md)).

### 3. Deploy the web app on Vercel

1. Import this repository into a new **Vercel** project (Next.js is detected automatically).
2. Attach your custom domain (e.g. `videos.yourdomain.com`).
3. Add every variable from `.env.example` in **Project Settings → Environment Variables**:
   - Set `BETTER_AUTH_URL` and `APP_URL` to your production HTTPS origin (e.g. `https://videos.yourdomain.com`).
   - Set `MEDIA_URL` to your R2 custom domain (e.g. `https://videos-cdn.yourdomain.com`).
   - Generate a fresh production `BETTER_AUTH_SECRET`.
4. Trigger a deployment.

### 4. Bootstrap the production Admin

With `.env.local` temporarily pointed at your production `DATABASE_URL` (or via `DATABASE_URL=... npm run create-admin`), create the first production Admin:

```bash
npm run create-admin
```

Once signed in, open **Admin → Users** in the web app to create additional Users, reset passwords, or remove accounts.

### 5. Hosting the Desktop App installer (optional)

The **Desktop App** download dialog in the navigation bar links to:

```text
<MEDIA_URL>/desktop/Heavensgate-Setup-<LATEST_DESKTOP_APP_VERSION>.exe
```

`LATEST_DESKTOP_APP_VERSION` and `MIN_DESKTOP_APP_VERSION` are defined in `src/lib/desktop.ts`. To publish an installer build to R2 with `Cache-Control: no-cache`:

```bash
npm run r2 -- put path/to/Heavensgate-Setup-0.2.0.exe desktop/Heavensgate-Setup-0.2.0.exe
```
