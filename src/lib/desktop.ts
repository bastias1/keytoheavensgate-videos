import { auth } from "@/lib/auth";
import { Refused } from "@/lib/refused";
import { MAX_VIDEO_BYTES } from "@/lib/upload-check";
import { confirmUpload, startUpload, type Storage, type Upload } from "@/lib/videos";

// The upload API the Desktop App calls with its bearer token (spec: .scratch/desktop-app). Each handler takes a
// Request and returns a JSON Response; the route files pass in `r2` (and confirm revalidates `/`).

/** The oldest Desktop App the upload API still serves; raise it when a release breaks the API. */
export const MIN_DESKTOP_APP_VERSION = "0.2.0";

/** The release the Download button offers, uploaded as desktop/Heavensgate-Setup-<version>.exe by the app's release.ps1. */
export const LATEST_DESKTOP_APP_VERSION = "0.2.0";

/** Whether `X-Desktop-App-Version` is a `major.minor.patch` at least MIN_DESKTOP_APP_VERSION, compared number by number. */
function supported(request: Request) {
  const version = request.headers.get("x-desktop-app-version") ?? "";
  if (!/^\d+\.\d+\.\d+$/.test(version)) return false;
  const [have, min] = [version, MIN_DESKTOP_APP_VERSION].map((v) => v.split(".").map(Number));
  const diff = have.map((n, i) => n - min[i]).find((d) => d !== 0) ?? 0;
  return diff >= 0;
}

const refuse = (status: number, error: string) => Response.json({ error }, { status });
const OUTDATED = "Download the new version from Desktop App on the website.";

/** The Upload Limits (ADR 0006). No session needed; `maxSeconds` is null while there is no length limit. */
export const handleDesktopLimits = (request: Request) =>
  supported(request) ? Response.json({ maxBytes: MAX_VIDEO_BYTES, maxSeconds: null }) : refuse(426, OUTDATED);

/** Checks the version and session, parses the JSON object body, and turns a Refused into a 400. */
async function desktopRoute(request: Request, run: (body: Record<string, unknown>, userId: string) => Promise<unknown>) {
  if (!supported(request)) return refuse(426, OUTDATED);
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return refuse(401, "Sign in again.");
  const body: unknown = await request.json().catch(() => null);
  if (typeof body !== "object" || body === null || Array.isArray(body)) return refuse(400, "Bad request.");
  try {
    return Response.json(await run(body as Record<string, unknown>, session.user.id));
  } catch (e) {
    if (e instanceof Refused) return refuse(400, e.message);
    throw e;
  }
}

export const handleDesktopStart = (storage: Storage, request: Request) =>
  desktopRoute(request, (body) => startUpload(storage, body as Upload));

/** Body `{ id, upload }`; returns the new Video's id and Share Link. */
export const handleDesktopConfirm = (storage: Storage, request: Request) =>
  desktopRoute(request, async ({ id, upload }, userId) => {
    const created = await confirmUpload(storage, userId, String(id), (upload ?? {}) as Upload);
    return { id: created.id, shareLink: `${new URL(request.url).origin}/v/${created.id}` };
  });
