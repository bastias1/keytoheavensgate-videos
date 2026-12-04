import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeAll, expect, test } from "vitest";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { video } from "@/db/schema";
import { type Admin, adminFrom, createUser, listAllVideos, listUsers, removeUser, setNewPassword } from "@/lib/admin";
import { auth, placeholderEmail } from "@/lib/auth";
import { confirmUpload, findVideo, startUpload, type Storage } from "@/lib/videos";

function fakeStorage() {
  const objects = new Map<string, number>();
  const storage: Storage = {
    async signPut(key) {
      return `https://r2.test/${key}`;
    },
    async sizeOf(key) {
      return objects.get(key) ?? null;
    },
    async remove(keys) {
      for (const key of keys) objects.delete(key);
    },
  };
  return { storage, objects };
}

const upload = { title: "Clutch", size: 1000, width: 1920, height: 1080, duration: 5 };

async function uploaded(fake: ReturnType<typeof fakeStorage>, userId: string) {
  const { id } = await startUpload(fake.storage, upload);
  fake.objects.set(`${id}/video.mp4`, upload.size);
  fake.objects.set(`${id}/thumb.jpg`, 50);
  return confirmUpload(fake.storage, userId, id, upload);
}

/** An uploaded Video's id, with its upload time set to `iso`. */
async function uploadedAt(fake: ReturnType<typeof fakeStorage>, userId: string, iso: string) {
  const { id } = await uploaded(fake, userId);
  await db.update(video).set({ createdAt: new Date(iso) }).where(eq(video.id, id));
  return id;
}

/** Creates a User directly (as the create-admin script does) and returns their id and signed-in request headers. */
async function signedIn(username: string, role: "admin" | "user") {
  const { user } = await auth.api.createUser({
    body: { email: placeholderEmail(username), password: "password123", name: username, role, data: { username } },
  });
  const signIn = await auth.api.signInUsername({ body: { username, password: "password123" }, returnHeaders: true });
  // Every cookie the browser would send back, including any cached session.
  const cookie = signIn.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
  return { id: user.id, headers: new Headers({ cookie }) };
}

/** The Admin value for these signed-in headers, read the way a request reads it. */
const adminOf = async (headers: Headers) => adminFrom(await auth.api.getSession({ headers }), headers);

let admin: Awaited<ReturnType<typeof signedIn>>;
let plain: Awaited<ReturnType<typeof signedIn>>;
let asBoss: Admin;

beforeAll(async () => {
  await migrate(db as Parameters<typeof migrate>[0], { migrationsFolder: "drizzle" });
  admin = await signedIn("boss", "admin");
  plain = await signedIn("pleb", "user");
  asBoss = await adminOf(admin.headers);
});

test("only an Admin's session makes an Admin value", async () => {
  await expect(adminOf(plain.headers)).rejects.toThrow(/Admins only/);
  await expect(adminOf(new Headers())).rejects.toThrow(/Admins only/);
  expect((await adminOf(admin.headers)).user.id).toBe(admin.id);
});

// Runs before any test here uploads a Video.
test("before anyone uploads, the Video list says there are no Videos at all, filtered or not", async () => {
  expect(await listAllVideos(asBoss, {})).toMatchObject({ total: 0, anyVideos: false });
  expect(await listAllVideos(asBoss, { user: "pleb" })).toMatchObject({ total: 0, anyVideos: false });
});

test("removing a User deletes their Videos and objects, and leaves other Users' Videos alone", async () => {
  const fake = fakeStorage();
  const leaver = await signedIn("leaver", "user");
  const [a, b] = [await uploaded(fake, leaver.id), await uploaded(fake, leaver.id)];
  const kept = await uploaded(fake, plain.id);

  await removeUser(asBoss, fake.storage, leaver.id);

  expect(await findVideo(a.id)).toBeNull();
  expect(await findVideo(b.id)).toBeNull();
  expect([...fake.objects.keys()].sort()).toEqual([`${kept.id}/thumb.jpg`, `${kept.id}/video.mp4`]);
  expect((await listUsers(asBoss, 1)).users.map((u) => u.username)).not.toContain("leaver");
  await expect(auth.api.signInUsername({ body: { username: "leaver", password: "password123" } })).rejects.toThrow();
});

test("an Admin can't remove themself, and nothing is deleted", async () => {
  const fake = fakeStorage();
  const mine = await uploaded(fake, admin.id);

  await expect(removeUser(asBoss, fake.storage, admin.id)).rejects.toThrow(/yourself/);
  expect(await findVideo(mine.id)).not.toBeNull();
  expect(fake.objects.size).toBe(2);
});

test("an Admin creates a User who can log in; a taken username is refused", async () => {
  await createUser(asBoss, "Newbie", "first password");
  await expect(auth.api.signInUsername({ body: { username: "newbie", password: "first password" } })).resolves.toBeTruthy();

  await expect(createUser(asBoss, "newbie", "other password")).rejects.toThrow("That username is taken.");
  await expect(createUser(asBoss, "shorty", "short")).rejects.toThrow(/8 characters/);
  await expect(createUser(asBoss, "   ", "long enough")).rejects.toThrow("Enter a username.");
});

test("an Admin gives a User a generated password and signs them out everywhere", async () => {
  const forgetful = await signedIn("forgetful", "user");

  const password = await setNewPassword(asBoss, forgetful.id);

  expect(password).toMatch(/^[^0Oo1lI]{16}$/);
  expect(await auth.api.getSession({ headers: forgetful.headers })).toBeNull();
  await expect(auth.api.signInUsername({ body: { username: "forgetful", password: "password123" } })).rejects.toThrow();
  await expect(auth.api.signInUsername({ body: { username: "forgetful", password } })).resolves.toBeTruthy();
});

test("Users come 20 to a page, oldest first, with their Video counts", async () => {
  const before = (await listUsers(asBoss, 1)).total;
  const fake = fakeStorage();
  const busy = await signedIn("busy", "user");
  await uploaded(fake, busy.id);
  await uploaded(fake, busy.id);
  for (let i = 0; i < 20; i++) await createUser(asBoss, `filler${i}`, "password123");

  const first = await listUsers(asBoss, 1);
  expect(first.total).toBe(before + 21);
  expect(first.users).toHaveLength(20);
  expect(first.users[0].username).toBe("boss");

  const pages = Math.ceil(first.total / 20);
  const last = await listUsers(asBoss, pages);
  expect(last.users).toHaveLength(first.total - 20 * (pages - 1));
  expect(last.users.at(-1)?.username).toBe("filler19");
  expect(await listUsers(asBoss, pages + 5)).toEqual(last);

  const everyone = [];
  for (let p = 1; p <= pages; p++) everyone.push(...(await listUsers(asBoss, p)).users);
  expect(everyone.find((u) => u.username === "busy")?.videos).toBe(2);
  expect(everyone.find((u) => u.username === "filler0")?.videos).toBe(0);
});

test("an Admin can't give themself a new password, and theirs is unchanged", async () => {
  await expect(setNewPassword(asBoss, admin.id)).rejects.toThrow("Change your own password in Settings.");
  await expect(auth.api.signInUsername({ body: { username: "boss", password: "password123" } })).resolves.toBeTruthy();
});

test("the Admin's Video list shows every User's Videos with their owner", async () => {
  const fake = fakeStorage();
  const theirs = await uploaded(fake, plain.id);

  expect((await listAllVideos(asBoss, {})).videos.find((v) => v.id === theirs.id)?.owner).toBe("pleb");
});

test("Videos filter by User and come 10 to a page, newest first", async () => {
  const fake = fakeStorage();
  const maker = await signedIn("maker", "user");
  const ids = [];
  for (let i = 0; i < 12; i++) ids.push(await uploadedAt(fake, maker.id, `2026-11-${10 + i}T12:00:00Z`));
  await uploaded(fake, plain.id);

  const first = await listAllVideos(asBoss, { user: "maker" });
  expect(first.total).toBe(12);
  expect(first.page).toBe(1);
  expect(first.videos.map((v) => v.id)).toEqual(ids.toReversed().slice(0, 10));

  const second = await listAllVideos(asBoss, { user: "maker", page: 2 });
  expect(second.videos.map((v) => v.id)).toEqual(ids.toReversed().slice(10));
  expect(await listAllVideos(asBoss, { user: "maker", page: 9 })).toEqual(second);

  expect(await listAllVideos(asBoss, { user: "nobody-by-that-name" })).toMatchObject({ videos: [], total: 0, anyVideos: true });
});

test("Videos filter by upload days, both ends included, in the given time zone", async () => {
  const fake = fakeStorage();
  const dated = await signedIn("dated", "user");
  const at = (iso: string) => uploadedAt(fake, dated.id, iso);
  const nov29 = await at("2026-11-29T23:00:00Z");
  const nov30 = await at("2026-11-30T03:00:00Z"); // 00:00 Nov 30 in Santiago (UTC-3)
  const lateNov30 = await at("2026-12-01T01:00:00Z"); // 22:00 Nov 30 in Santiago
  const dec1 = await at("2026-12-01T12:00:00Z");
  const ids = async (filters: Parameters<typeof listAllVideos>[1]) =>
    (await listAllVideos(asBoss, { user: "dated", ...filters })).videos.map((v) => v.id);

  expect(await ids({ from: "2026-11-30", to: "2026-11-30" })).toEqual([nov30]);
  expect(await ids({ from: "2026-11-30", to: "2026-11-30", tz: "America/Santiago" })).toEqual([lateNov30, nov30]);
  expect(await ids({ from: "2026-11-30", to: "2026-11-30", tz: "Mars/Olympus_Mons" })).toEqual([nov30]);
  expect(await ids({ from: "2026-12-01" })).toEqual([dec1, lateNov30]);
  expect(await ids({ to: "2026-11-29" })).toEqual([nov29]);
  expect(await ids({ from: "2026-02-30", to: "yesterday" })).toEqual([dec1, lateNov30, nov30, nov29]);
});
