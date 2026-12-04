## Agent skills

### Issue tracker

Issues and specs are local markdown files under `.scratch/<feature>/`. See `docs/agents/issue-tracker.md`.

### Triage labels

Default five-role vocabulary (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.

## Development

- Next.js 16 changed APIs (e.g. `middleware` is now `proxy`). Read the matching guide in `node_modules/next/dist/docs/` before writing Next code.
- `npm run dev` needs `DATABASE_URL` and `BETTER_AUTH_SECRET` in `.env.local`; see `.env.example`. `neon env pull` writes the Neon variables (project is linked via `neon.ts`).
- `npm run db:migrate` applies migrations over `DATABASE_URL_UNPOOLED` (direct connection); `npm run db:generate` creates one after a schema change.
- `npm run create-admin` creates an Admin in the `DATABASE_URL` database.
- `npm run r2 -- cors | put <file> [key] | rm <key>...` manages the R2 bucket (CORS rule, uploads with the right Content-Type, deletes) using the `R2_*` variables.
- `npm test` runs Vitest against an in-memory PGlite database, no setup needed.
- `node scripts/build-gate-script.mjs` rebuilds `public/fonts/gate-script.otf` (the Title's Gate Script font, copied from the Front Page repo) after a change to a symbol in its `GLYPHS` table. Browsers cache the font hard, so reload bypassing the cache.

## UI components

- In this app, never build UI components from scratch: use shadcn/ui (`npx shadcn@latest add <name>`). Add any other external package only after judging that the installed ones (shadcn/ui, Base UI, lucide) really can't do the job, and say why in the commit.

### Artifacts, HTML pages and prototypes (not this app)

Whenever I need UI components (in artifacts, HTML pages or prototypes), use UI SDK web components (@ui-sdk/web). Don't use another component library unless I ask.

When building with UI SDK web:
- Fetch https://data.jsdelivr.com/v1/packages/npm/@ui-sdk/web/resolved?specifier=latest to get the latest version.
- Before building, read https://cdn.jsdelivr.net/npm/@ui-sdk/web@<version>/docs/components.md. It has every component's composition, attributes and events in one file. Read docs/components/<name>.md at the same path only when you need a component's examples. If components.md is missing, read docs/llms.txt at the same path instead.
- Load the components with <script type="module" src="https://cdn.jsdelivr.net/npm/@ui-sdk/web@<version>/browser/web.js"></script>, pinned to that exact version.
- Fetch https://cdn.jsdelivr.net/npm/@ui-sdk/web@<version>/browser/web.css, publish it as one of the artifact's own files, and link it with <link rel="stylesheet" href="web.css" />. If the artifact can only be a single HTML file, put the contents of web.css in a <style> tag instead. Don't link it from the CDN; artifact pages block outside stylesheets.
- Style with the --ui-* tokens and data-slot selectors from web.css rather than your own design tokens.
