# Video files live on Cloudflare R2, not on Vercel

The app runs on Vercel with Neon Postgres, but Video files and thumbnails are stored in a public R2 bucket served from `videos-cdn.keytoheavensgate.me`. Videos are up to 400 MB and are downloaded in full on every play. Serving them through Vercel would quickly use up the Hobby plan's bandwidth, and Vercel Blob's free storage is about 1 GB. R2 has no egress fees and supports range requests natively. Vercel functions also reject request bodies over about 4.5 MB, so browsers upload straight to R2 through a signed URL that locks in the file size, and the app only records the result.

## Consequences

- R2 custom domains require Cloudflare DNS, so the whole domain's DNS lives on Cloudflare. `videos.` is a DNS-only CNAME to Vercel.
- The file host must be a first-level subdomain, because Cloudflare's free certificate doesn't cover deeper names.
