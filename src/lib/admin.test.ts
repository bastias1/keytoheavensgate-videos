import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeAll, expect, test } from "vitest";
import { db } from "@/db";
import { createUser, listAllVideos, listUsers, removeUser, setPassword } from "@/lib/admin";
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

/** Creates a User directly (as the create-admin script does) and returns their id and signed-in request headers. */
async function signedIn(username: string, role: "admin" | "user") {
  const { user } = await auth.api.createUser({
    body: { email: placeholderEmail(username), password: "password123", name: username, role, data: { username } },
  });
  const signIn = await auth.api.signInUsername({ body: { username, password: "password123" }, returnHeaders: true });
  return { id: user.id, headers: new Headers({ cookie: signIn.headers.get("set-cookie") ?? "" }) };
}

let admin: Awaited<ReturnType<typeof signedIn>>;
let plain: Awaited<ReturnType<typeof signedIn>>;

beforeAll(async () => {
  await migrate(db as Parameters<typeof migrate>[0], { migrationsFolder: "drizzle" });
  admin = await signedIn("boss", "admin");
  plain = await signedIn("pleb", "user");
});

test("a non-Admin calling any admin action is refused", async () => {
  const { storage } = fakeStorage();
  const h = plain.headers;
  await expect(createUser(h, "sneaky", "password123")).rejects.toThrow(/Admins only/);
  await expect(setPassword(h, admin.id, "hijacked123")).rejects.toThrow(/Admins only/);
  await expect(removeUser(storage, h, admin.id)).rejects.toThrow(/Admins only/);
  await expect(listUsers(h)).rejects.toThrow(/Admins only/);
  await expect(listAllVideos(h)).rejects.toThrow(/Admins only/);

  await expect(auth.api.signInUsername({ body: { username: "sneaky", password: "password123" } })).rejects.toThrow();
  await expect(auth.api.signInUsername({ body: { username: "boss", password: "hijacked123" } })).rejects.toThrow();
});

test("removing a User deletes their Videos and objects, and leaves other Users' Videos alone", async () => {
  const fake = fakeStorage();
  const leaver = await signedIn("leaver", "user");
  const [a, b] = [await uploaded(fake, leaver.id), await uploaded(fake, leaver.id)];
  const kept = await uploaded(fake, plain.id);

  await removeUser(fake.storage, admin.headers, leaver.id);

  expect(await findVideo(a.id)).toBeNull();
  expect(await findVideo(b.id)).toBeNull();
  expect([...fake.objects.keys()].sort()).toEqual([`${kept.id}/thumb.jpg`, `${kept.id}/video.mp4`]);
  expect((await listUsers(admin.headers)).map((u) => u.username)).not.toContain("leaver");
  await expect(auth.api.signInUsername({ body: { username: "leaver", password: "password123" } })).rejects.toThrow();
});

test("an Admin can't remove themself, and nothing is deleted", async () => {
  const fake = fakeStorage();
  const mine = await uploaded(fake, admin.id);

  await expect(removeUser(fake.storage, admin.headers, admin.id)).rejects.toThrow(/yourself/);
  expect(await findVideo(mine.id)).not.toBeNull();
  expect(fake.objects.size).toBe(2);
});

test("an Admin creates a User who can log in; a taken username is refused", async () => {
  await createUser(admin.headers, "Newbie", "first password");
  await expect(auth.api.signInUsername({ body: { username: "newbie", password: "first password" } })).resolves.toBeTruthy();

  await expect(createUser(admin.headers, "newbie", "other password")).rejects.toThrow("That username is taken.");
  await expect(createUser(admin.headers, "shorty", "short")).rejects.toThrow(/8 characters/);
  await expect(createUser(admin.headers, "   ", "long enough")).rejects.toThrow("Enter a username.");
});

test("an Admin sets a new password for a User", async () => {
  const forgetful = await signedIn("forgetful", "user");

  await setPassword(admin.headers, forgetful.id, "brand new one");

  await expect(auth.api.signInUsername({ body: { username: "forgetful", password: "password123" } })).rejects.toThrow();
  await expect(auth.api.signInUsername({ body: { username: "forgetful", password: "brand new one" } })).resolves.toBeTruthy();
});

test("the Admin's Video list shows every User's Videos with their owner", async () => {
  const fake = fakeStorage();
  const theirs = await uploaded(fake, plain.id);

  expect((await listAllVideos(admin.headers)).find((v) => v.id === theirs.id)?.owner).toBe("pleb");
});
