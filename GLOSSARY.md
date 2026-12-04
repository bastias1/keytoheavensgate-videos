# Heavensgate

A private service where a small, closed group uploads short videos and shares them as links that play inline in Discord.

## People

**User**:
A person with an account, created for them by an Admin. Every User can upload Videos.
_Avoid_: Member, uploader, account

**Admin**:
A User who can also create and remove other Users, give a User a new password the app generates (signing them out everywhere), and delete any Video. There is no self-registration.
_Avoid_: Owner, superuser

## Videos

**Video**:
A short clip a User uploaded and owns, kept until it is deleted.
_Avoid_: Clip, upload, media, file

**Your Videos**:
The page a signed-in User lands on, listing the Videos they own and taking new ones.
_Avoid_: Library, dashboard, home

**Share Page**:
The public web page for one Video, which plays inline in Discord and as a player in a browser.
_Avoid_: Embed page, landing page, player page

**Share Link**:
The unlisted URL of a Share Page, which anyone holding it can open.
_Avoid_: Public link, permalink

**Embed**:
The preview Discord draws in chat when a Share Link is posted.
_Avoid_: Card, preview, unfurl

**Upload Limits**:
The largest size and longest length a Video may have. The site sets them; the Desktop App asks the site for them.
_Avoid_: Caps, quotas, max size

## Site

**Front Page**:
The public page at the bare domain, apart from the app: an artwork carrying only the Heavensgate name, with no way in.
_Avoid_: Landing page, homepage, splash page

**Gate Script**:
Heavensgate's own invented alphabet, one symbol per letter, used where text should look cryptic rather than be read.
_Avoid_: Fantasy font, runes, glyphs

## Apps

**Desktop App**:
The Windows program a User installs to send Videos to Heavensgate from the right-click menu, which copies the Share Link to the clipboard.
_Avoid_: Uploader, client, Windows tool
