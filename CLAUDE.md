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
