import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeAll, expect, test } from "vitest";
import { db } from "@/db";
import { auth, placeholderEmail } from "@/lib/auth";
import { handleDesktopConfirm, handleDesktopLimits, handleDesktopStart, MIN_DESKTOP_APP_VERSION } from "@/lib/desktop";
import { MAX_VIDEO_BYTES } from "@/lib/upload-check";
import { findVideo } from "@/lib/videos";
import { fakeStorage } from "@/test/fake-storage";

const upload = { title: "Clutch", size: 1000, width: 1920, height: 1080, duration: 5 };

/** A request as the Desktop App sends it: JSON body, its version, and optionally its bearer token. */
function desktopRequest(path: string, body: unknown, { version, token }: { version?: string; token?: string } = {}) {
  const headers = new Headers({ "content-type": "application/json" });
  if (version) headers.set("x-desktop-app-version", version);
  if (token) headers.set("authorization", `Bearer ${token}`);
  return new Request(`http://localhost:3000${path}`, { method: "POST", headers, body: JSON.stringify(body) });
}

beforeAll(async () => {
  await migrate(db as Parameters<typeof migrate>[0], { migrationsFolder: "drizzle" });
});

/** Signs a new User in through the auth route the way the Desktop App does and returns the bearer token. Tests skip the origin check, so this doesn't prove a request without Origin passes it; the source does (no cookie, no check). */
async function desktopSignIn(username: string) {
  await auth.api.createUser({
    body: { email: placeholderEmail(username), password: "password123", name: username, data: { username } },
  });
  const res = await auth.handler(
    desktopRequest("/api/auth/sign-in/username", { username, password: "password123", rememberMe: true }),
  );
  expect(res.status).toBe(200);
  const token = res.headers.get("set-auth-token");
  expect(token).toBeTruthy();
  return token!;
}

test("a signed-in Desktop App at the oldest supported version starts an upload", async () => {
  const token = await desktopSignIn("starter");
  const res = await handleDesktopStart(
    fakeStorage().storage,
    desktopRequest("/api/desktop/start", upload, { version: MIN_DESKTOP_APP_VERSION, token }),
  );
  expect(res.status).toBe(200);
  const body = await res.json();
  expect(body.id).toMatch(/^[A-Za-z0-9_-]{10}$/);
  expect(body.fileUrl).toMatch(/^https:\/\/r2\.test\/.+\?signed$/);
  expect(body.thumbnailUrl).toMatch(/^https:\/\/r2\.test\/.+\?signed$/);
  expect(body.thumbnailUrl).not.toBe(body.fileUrl);
});

test("a supported Desktop App gets the Upload Limits without signing in; an outdated one is told to update", async () => {
  const limits = (version: string) =>
    handleDesktopLimits(new Request("http://localhost:3000/api/desktop/limits", { headers: { "x-desktop-app-version": version } }));
  const res = await limits(MIN_DESKTOP_APP_VERSION);
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ maxBytes: MAX_VIDEO_BYTES, maxSeconds: null });
  expect((await limits("0.1.0")).status).toBe(426);
});

test("a Desktop App without a session is told to sign in again", async () => {
  const fake = fakeStorage();
  const res = await handleDesktopStart(
    fake.storage,
    desktopRequest("/api/desktop/start", upload, { version: MIN_DESKTOP_APP_VERSION, token: "not-a-session" }),
  );
  expect(res.status).toBe(401);
  expect(await res.json()).toEqual({ error: "Sign in again." });
});

test.each(["0.1.0", "0.1.10", "not-a-version"])("a Desktop App at version %s is told to update", async (version) => {
  const res = await handleDesktopStart(fakeStorage().storage, desktopRequest("/api/desktop/start", upload, { version }));
  expect(res.status).toBe(426);
});

test.each(["0.2.1", "0.10.0", "1.0.0"])("a Desktop App at the newer version %s is served", async (version) => {
  const token = await desktopSignIn(`newer_${version.replaceAll(".", "_")}`);
  const res = await handleDesktopStart(fakeStorage().storage, desktopRequest("/api/desktop/start", upload, { version, token }));
  expect(res.status).toBe(200);
});

test("a refused upload returns the Video rule's reason", async () => {
  const token = await desktopSignIn("refused");
  const res = await handleDesktopStart(
    fakeStorage().storage,
    desktopRequest("/api/desktop/start", { ...upload, size: MAX_VIDEO_BYTES + 1 }, { version: MIN_DESKTOP_APP_VERSION, token }),
  );
  expect(res.status).toBe(400);
  expect(await res.json()).toEqual({ error: "Videos can be at most 2 GB." });
});

test.each([["not json"], [null], [[1, 2]]])("a malformed body (%j) is refused, not a crash", async (body) => {
  const token = await desktopSignIn(`malformed_${String(Math.random()).slice(2, 8)}`);
  const request = desktopRequest("/api/desktop/start", null, { version: MIN_DESKTOP_APP_VERSION, token });
  const res = await handleDesktopStart(
    fakeStorage().storage,
    new Request(request, { body: typeof body === "string" ? body : JSON.stringify(body) }),
  );
  expect(res.status).toBe(400);
});

test("confirming a finished upload creates the User's Video and returns its Share Link", async () => {
  const token = await desktopSignIn("confirmer");
  const fake = fakeStorage();
  const options = { version: MIN_DESKTOP_APP_VERSION, token };
  const started = await (await handleDesktopStart(fake.storage, desktopRequest("/api/desktop/start", upload, options))).json();
  const id = started.id;
  fake.put(started.fileUrl, upload.size);
  fake.put(started.thumbnailUrl, 50);

  const res = await handleDesktopConfirm(fake.storage, desktopRequest("/api/desktop/confirm", { id, upload }, options));

  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ id, shareLink: `http://localhost:3000/v/${id}` });
  const session = await auth.api.getSession({ headers: new Headers({ authorization: `Bearer ${token}` }) });
  expect(await findVideo(id)).toMatchObject({ userId: session!.user.id, title: "Clutch" });
});

test("confirming an upload whose file never arrived returns the reason", async () => {
  const token = await desktopSignIn("unfinished");
  const fake = fakeStorage();
  const options = { version: MIN_DESKTOP_APP_VERSION, token };
  const { id } = await (await handleDesktopStart(fake.storage, desktopRequest("/api/desktop/start", upload, options))).json();

  const res = await handleDesktopConfirm(fake.storage, desktopRequest("/api/desktop/confirm", { id, upload }, options));

  expect(res.status).toBe(400);
  expect(await res.json()).toEqual({ error: "The upload didn't finish. Please try again." });
});

test("a Desktop App whose sessions an Admin revoked is told to sign in again", async () => {
  const token = await desktopSignIn("revoked");
  await auth.api.createUser({
    body: { email: placeholderEmail("revoker"), password: "password123", name: "revoker", role: "admin", data: { username: "revoker" } },
  });
  const signIn = await auth.api.signInUsername({ body: { username: "revoker", password: "password123" }, returnHeaders: true });
  const adminHeaders = new Headers({ authorization: `Bearer ${signIn.headers.get("set-auth-token")}` });
  const revoked = await auth.api.getSession({ headers: new Headers({ authorization: `Bearer ${token}` }) });

  await auth.api.revokeUserSessions({ body: { userId: revoked!.user.id }, headers: adminHeaders });

  const res = await handleDesktopStart(
    fakeStorage().storage,
    desktopRequest("/api/desktop/start", upload, { version: MIN_DESKTOP_APP_VERSION, token }),
  );
  expect(res.status).toBe(401);
});

test("a Desktop App that doesn't send its version is told to update", async () => {
  const res = await handleDesktopStart(fakeStorage().storage, desktopRequest("/api/desktop/start", upload));
  expect(res.status).toBe(426);
  expect(await res.json()).toEqual({ error: "Download the new version from Desktop App on the website." });
});
