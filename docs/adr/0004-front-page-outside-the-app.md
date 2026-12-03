# The Front Page lives outside the app

The bare domain `keytoheavensgate.me` shows the Front Page and nothing else: no redirects, no other routes. Every domain on a Vercel project serves the whole app, so putting the Front Page in this project would expose `/login`, `/admin` and Share Pages on the bare domain unless a proxy filtered them by host. The Front Page therefore has its own repository and Vercel project. It is a Next.js app, so routes or features can be added later without changing stacks. It shares no code with this app: its sky renders a different scene (inside the clouds, not above water).

## Considered Options

- Same Vercel project, with `proxy.ts` rewriting by host: rejected, as it needs host routing just to keep the app off the bare domain.
- A plain static site (Vite + three.js): lighter, but would need replacing if the Front Page grows routes.
