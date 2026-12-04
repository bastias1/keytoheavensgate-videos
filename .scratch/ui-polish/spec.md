# Spec: UI polish

**Status:** ready-for-agent

## Problem Statement

Several parts of the site give no feedback or show the wrong state:

- Changing a filter on the Admin Videos tab (or a page in the pager) leaves the old list on screen with no sign anything is happening, then it swaps. It looks like the click did nothing.
- The Nav always highlights "Heavensgate", whatever page you're on.
- The Desktop App download is buried in Settings.
- The Admin page shows nothing on first load instead of a skeleton.
- The Create User form takes a whole card above the Users table.
- Removing a User leaves their row in the table until a reload.

## Solution

See `GLOSSARY.md` for the vocabulary (User, Admin, Video, Desktop App). An Admin **removes** a User; the UI and these tickets say "remove", not "delete".

## User Stories

### Loading feedback

1. As an Admin, I want the Video list to fade with a spinner on top while a new filter's results load, so that I know my change was taken. The filter bar stays usable.
2. As an Admin, I want the same feedback when I click a page in the pager on the Users and Videos tabs.
3. As an Admin, I want the spinner to show only when the wait passes 200 ms, like the site's other spinners, so that quick loads don't flash.
4. As an Admin, I want a skeleton on the first load of `/admin` (Nav pill, "Admin" title, tab bar, Users placeholder), so that the page doesn't sit blank.

### Nav

5. As a User, I want the Nav to highlight the page I'm on, so that I know where I am. "Admin" stays highlighted on every `/admin/*` page; "Heavensgate" only on `/`.
6. As a User, I want a "Desktop App" item in the Nav that opens a dialog with the Download button and the "Windows protected your PC → More info → Run anyway" note, so that I can find the app without digging into Settings.
7. As a User on a phone, I don't see the "Desktop App" item (hidden below `sm`), since the app only runs on Windows and the Nav is already full.
8. As a User, I no longer see the Desktop App card in Settings; it lives in the Nav.

### Users tab

9. As an Admin, I want a "Create User" button right-aligned above the Users table that opens a dialog with the Username and Initial password fields, so that the table is the focus of the tab.
10. As an Admin, I want the dialog to close and a "Created {name}." toast to appear on success, and the new User to show in the table.
11. As an Admin, I want errors (username taken, password too short) shown inline in the dialog with what I typed kept, so that I can fix and resubmit.
12. As an Admin, I want a removed User's row to leave the table once the server confirms, with a "User removed." toast, so that the list matches reality without a reload. The `⋯` button keeps its spinner meanwhile.

## Out of Scope

- Optimistic removal (the row leaving before the server confirms): removing a User deletes all their Videos and can't be undone.
- The Desktop App on macOS or Linux.
- Loading feedback on the User's own Videos page (it has no filters or pager).
