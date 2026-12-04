# The Desktop App asks the site for the Upload Limits

ADR 0003 has the Desktop App copy the site's upload-check code, numbers included. When the site raised its size limit from 400 MB to 2 GB and dropped the 90-second limit, every installed app went on refusing Videos the site would take, until a new app was released. So the site now serves its Upload Limits at `GET /api/desktop/limits` (`{ maxBytes, maxSeconds }`, `maxSeconds` null when there is none), and the app fetches them once per Video, just before checking it. The endpoint needs no sign-in, since the limits are not secret, but it refuses outdated apps like the other desktop routes. If the fetch fails, that Video fails with the usual connection message: `start` would fail too, so a built-in fallback would only hide the problem. The codec rules (ADR 0002) and the 64–3840 pixel bounds stay copied in the app's code, because they describe what Discord can play, not a setting. This replaces ADR 0003 only for the size and duration numbers.

## Considered Options

- Keep copying the numbers and release a new app for each change: rejected. Changing a limit should not need a release of the app.
- Drop the size and duration checks in the app and rely on `start` refusing: rejected. The server checks size but not duration, so a future duration limit would go unchecked.
- Built-in fallback numbers when the site can't be reached: rejected, as above.
