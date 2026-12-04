# 03: Desktop App download in the Nav

**What to build:** A "Desktop App" Nav item opens a dialog with the Settings card's explanation and Download button; the card leaves Settings. Spec stories 6, 7, 8.

**Blocked by:** 02 (both change the Nav)

**Status:** ready-for-agent

- [x] "Desktop App" Nav item, hidden below `sm`, opens a shadcn Dialog
- [x] The dialog has the right-click explanation, the SmartScreen note and the Download button (`mediaUrl("desktop/Heavensgate-Setup.exe")`)
- [x] The Desktop App card is removed from Settings, and the Settings loading skeleton drops its second card

## Comments

**2026-12-03, branch `ui-polish`:**
- `DesktopAppDialog` lives in `src/components/nav.tsx` and is built on the server, since `mediaUrl` reads a server env var. The trigger is a `navItem` button with `hidden sm:inline-block`.
- The upload API's 426 for an outdated Desktop App said "Download the new version from Settings."; it now says "…from Desktop App on the website." The Desktop App shows the server's text as is; its repository's `api.rs` tests mock the old text, which is harmless.
- Checked in the browser: the dialog opens with the text and the CDN link, focus moves in, Escape closes it, and at 375px the item is `display: none`. Typecheck, lint and the full suite pass (the suite needs `--no-file-parallelism` while the dev server is compiling, or the PGlite hooks time out).
- Not done: `PageSkeleton`'s Nav bar is a fixed `w-72`, so on wide screens the real Nav is now a little wider than its skeleton.
