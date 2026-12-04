# The Desktop App signs the browser in with a one-time token

The Desktop App's "Your Videos" button opens Your Videos in the User's browser, already signed in as the User signed into the app. The app holds a bearer session token, but the browser signs in with a cookie and can't use that token. So the app asks the site for a one-time token (`POST /api/auth/desktop/hand-off`, a small Better Auth plugin in `src/lib/desktop-hand-off.ts`), which works only once and expires after a minute. It then opens `/api/auth/desktop/open?token=…` in the default browser. The site trades the token for a new browser session, a normal 400-day "Remember me" session, and redirects to Your Videos. A login token in a URL is deliberate: it is useless once used or after a minute, and the app's own session token never leaves the app.

## Considered Options

- Opening the site plainly and letting it ask for a log-in: no site changes, but the User types their password again, which the button exists to avoid.
- Putting the app's session token in the URL: rejected. It is long-lived, and it would land in browser history.
- Better Auth's `oneTimeToken` plugin: rejected. Its verify hands the browser the app's own session, so logging out of the app would log the browser out too.

## Consequences

- The browser session is separate from the app's. Logging out of the app leaves the browser signed in, and an Admin's new password ends both.
- If the browser is signed in as a different User, the hand-off switches it to the app's User.
