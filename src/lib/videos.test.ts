import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeAll, expect, test } from "vitest";
import { db } from "@/db";
import { user } from "@/db/schema";
import { MAX_VIDEO_BYTES } from "@/lib/upload-check";
import { confirmUpload, deleteVideo, findVideo, listVideos, startUpload, type Storage } from "@/lib/videos";

/** Storage that keeps object sizes in memory and records what each signed URL allows. */
function fakeStorage() {
  const objects = new Map<string, number>();
  const signed = new Map<string, { contentType: string; size?: number }>();
  const storage: Storage = {
    async signPut(key, contentType, size?: number) {
      signed.set(key, { contentType, size });
      return `https://r2.test/${key}?signed`;
    },
    async sizeOf(key) {
      return objects.get(key) ?? null;
    },
    async remove(keys) {
      for (const key of keys) objects.delete(key);
    },
  };
  return { storage, objects, signed };
}

const upload = { title: "Clutch 1v3", size: 20_000_000, width: 1920, height: 1080, duration: 20.3 };

beforeAll(async () => {
  await migrate(db as Parameters<typeof migrate>[0], { migrationsFolder: "drizzle" });
  await db.insert(user).values([
    { id: "u1", name: "ayrton", email: "ayrton@users.heavensgate.invalid" },
    { id: "u2", name: "friend", email: "friend@users.heavensgate.invalid" },
    { id: "lister", name: "lister", email: "lister@users.heavensgate.invalid" },
    { id: "someone-else", name: "someone-else", email: "someone-else@users.heavensgate.invalid" },
  ]);
});

test("Start upload refuses a file over the size cap", async () => {
  const { storage, signed } = fakeStorage();
  await expect(startUpload(storage, { ...upload, size: MAX_VIDEO_BYTES + 1 })).rejects.toThrow(/400 MB/);
  expect(signed.size).toBe(0);
});

test("Start upload returns a 10-character URL-safe ID and signed PUT URLs locked to type and size", async () => {
  const { storage, signed } = fakeStorage();
  const started = await startUpload(storage, upload);

  expect(started.id).toMatch(/^[A-Za-z0-9_-]{10}$/);
  expect(started.fileUrl).toBe(`https://r2.test/${started.id}/video.mp4?signed`);
  expect(started.thumbnailUrl).toBe(`https://r2.test/${started.id}/thumb.jpg?signed`);
  expect(signed.get(`${started.id}/video.mp4`)).toEqual({ contentType: "video/mp4", size: upload.size });
  expect(signed.get(`${started.id}/thumb.jpg`)?.contentType).toBe("image/jpeg");
});

test("every upload gets a different ID", async () => {
  const { storage } = fakeStorage();
  const ids = await Promise.all(Array.from({ length: 200 }, () => startUpload(storage, upload).then((s) => s.id)));
  expect(new Set(ids).size).toBe(200);
});

test("Confirm upload creates the Video once both objects arrived at the declared size", async () => {
  const { storage, objects } = fakeStorage();
  const { id } = await startUpload(storage, upload);
  objects.set(`${id}/video.mp4`, upload.size);
  objects.set(`${id}/thumb.jpg`, 50_000);

  await confirmUpload(storage, "u1", id, upload);

  expect(await findVideo(id)).toMatchObject({ id, userId: "u1", ...upload });
});

test("Confirm upload ignores extra fields slipped into the upload, such as another owner", async () => {
  const { storage, objects } = fakeStorage();
  const { id } = await startUpload(storage, upload);
  objects.set(`${id}/video.mp4`, upload.size);
  objects.set(`${id}/thumb.jpg`, 50_000);
  const tampered = { ...upload, id: "elsewhere1", userId: "u2", createdAt: new Date("2000-01-01") };

  await confirmUpload(storage, "u1", id, tampered);

  const created = await findVideo(id);
  expect(created).toMatchObject({ id, userId: "u1" });
  expect(created!.createdAt.getFullYear()).toBeGreaterThan(2000);
  expect(await findVideo("elsewhere1")).toBeNull();
});

test("Confirm upload refuses a stored file whose size doesn't match, and deletes what arrived", async () => {
  const { storage, objects } = fakeStorage();
  const { id } = await startUpload(storage, upload);
  objects.set(`${id}/video.mp4`, upload.size + 1);
  objects.set(`${id}/thumb.jpg`, 50_000);

  await expect(confirmUpload(storage, "u1", id, upload)).rejects.toThrow();
  expect(objects.size).toBe(0);
  expect(await findVideo(id)).toBeNull();
});

test("Confirm upload refuses when the thumbnail is missing, and deletes the file", async () => {
  const { storage, objects } = fakeStorage();
  const { id } = await startUpload(storage, upload);
  objects.set(`${id}/video.mp4`, upload.size);

  await expect(confirmUpload(storage, "u1", id, upload)).rejects.toThrow();
  expect(objects.size).toBe(0);
  expect(await findVideo(id)).toBeNull();
});

test("Confirm upload refuses an ID that isn't a Video ID", async () => {
  const { storage } = fakeStorage();
  await expect(confirmUpload(storage, "u1", "../other/x", upload)).rejects.toThrow();
});

test("Confirm upload with an existing Video's ID refuses and leaves that Video's files alone", async () => {
  const { storage, objects } = fakeStorage();
  const { id } = await startUpload(storage, upload);
  objects.set(`${id}/video.mp4`, upload.size);
  objects.set(`${id}/thumb.jpg`, 50_000);
  await confirmUpload(storage, "u1", id, upload);

  await expect(confirmUpload(storage, "u2", id, { ...upload, size: 1 })).rejects.toThrow();
  expect(objects.size).toBe(2);
  expect(await findVideo(id)).toMatchObject({ userId: "u1" });
});

/** Uploads and confirms a Video for this User, as the browser would. */
async function uploaded(fake: ReturnType<typeof fakeStorage>, userId: string, title = upload.title) {
  const { id } = await startUpload(fake.storage, upload);
  fake.objects.set(`${id}/video.mp4`, upload.size);
  fake.objects.set(`${id}/thumb.jpg`, 50_000);
  return confirmUpload(fake.storage, userId, id, { ...upload, title });
}

test("listing returns only the session User's Videos, newest first", async () => {
  const fake = fakeStorage();
  await uploaded(fake, "lister", "first");
  await uploaded(fake, "someone-else", "not mine");
  await uploaded(fake, "lister", "second");

  expect((await listVideos("lister")).map((v) => v.title)).toEqual(["second", "first"]);
});

test("the owner deletes a Video: both objects and the record are gone", async () => {
  const fake = fakeStorage();
  const { id } = await uploaded(fake, "u1");

  await deleteVideo(fake.storage, { id: "u1" }, id);

  expect(fake.objects.size).toBe(0);
  expect(await findVideo(id)).toBeNull();
});

test("a User can't delete another User's Video", async () => {
  const fake = fakeStorage();
  const { id } = await uploaded(fake, "u1");

  await expect(deleteVideo(fake.storage, { id: "u2", role: "user" }, id)).rejects.toThrow(/not found/);

  expect(fake.objects.size).toBe(2);
  expect(await findVideo(id)).toMatchObject({ userId: "u1" });
});

test("an Admin can delete another User's Video", async () => {
  const fake = fakeStorage();
  const { id } = await uploaded(fake, "u1");

  await deleteVideo(fake.storage, { id: "u2", role: "admin" }, id);

  expect(fake.objects.size).toBe(0);
  expect(await findVideo(id)).toBeNull();
});
