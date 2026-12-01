# 07: Download the Desktop App from Settings

**What to build:** The Settings page gets a "Desktop App for Windows" card with a download button for the installer on R2 and a note about the one-time SmartScreen warning. Spec stories 5, 6, "Settings page (site)".

**Blocked by:** 04 (an installer to ship)

**Status:** ready-for-agent

- [ ] Settings card with a download button linking `mediaUrl("desktop/Heavensgate-Setup.exe")` and the "Windows protected your PC → More info → Run anyway" note
- [ ] A release script in `desktop/` builds the installer and uploads it with `npm run r2 -- put <file> desktop/Heavensgate-Setup.exe` from this repository
- [ ] `MIN_DESKTOP_APP_VERSION` raised whenever a release breaks the API (noted in the Desktop App's README)
- [ ] Manual (needs the production R2 credentials, so a human runs it): upload the first installer and download it from the Settings page on another PC
