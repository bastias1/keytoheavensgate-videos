# 07: Download the Desktop App from the Nav

**What to build:** The Nav gets a "Desktop App" button that opens a dialog with a download button for the installer on R2 and a note about the one-time SmartScreen warning. Spec stories 5, 6.

**Blocked by:** 04 (an installer to ship)

**Status:** ready-for-agent

- [x] Nav dialog with a download button linking `mediaUrl("desktop/Heavensgate-Setup.exe")` and the "Windows protected your PC → More info → Run anyway" note
- [x] A release script in `desktop/` builds the installer and uploads it with `npm run r2 -- put <file> desktop/Heavensgate-Setup.exe` from this repository
- [x] `MIN_DESKTOP_APP_VERSION` raised whenever a release breaks the API (noted in the Desktop App's README)
- [ ] Manual (needs the production R2 credentials, so a human runs it): upload the first installer and download it from the Nav on another PC

## Comments

**2026-12-01, branch `loading-states`:**
- `desktop/release.ps1` builds with `npm run tauri build` and uploads the newest `*-setup.exe` through the site's `npm run r2 -- put`; it refuses to run while `HEAVENSGATE_SITE_URL` points the build at another site. `r2 put` now takes `.exe` and uploads it with `Cache-Control: no-cache`, so a new release under the same key isn't hidden behind the CDN cache.
- The release steps, including when to raise `MIN_DESKTOP_APP_VERSION`, are in `desktop/README.md`.
- The download first lived in a Settings card and moved to the Nav (UI polish). It was not looked at in a browser yet (typecheck and lint pass).
