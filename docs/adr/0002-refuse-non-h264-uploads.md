# Refuse uploads Discord can't play instead of converting them

Discord plays H.264 + AAC MP4 reliably; HEVC and AV1 fail on some clients, especially mobile. Converting would need a server running ffmpeg (or ffmpeg.wasm in the browser, which is too slow for 400 MB files). Our Videos are OBS recordings whose encoder the Users control, so the upload page refuses anything that isn't H.264/AAC MP4, over 90 s, or over 400 MB, and explains how to fix it (switch OBS to H.264, or remux `.mkv` to `.mp4`). These checks run only in the browser. A User who bypasses them only breaks their own Video, while the server still enforces size and ownership. The Desktop App runs the same checks on the User's PC (ADR 0003).

## Considered Options

- Server-side conversion: rejected for now. It's the path to take if Videos from other sources (such as phones) become common.
