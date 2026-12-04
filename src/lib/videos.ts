import { randomBytes } from "node:crypto";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { video } from "@/db/schema";
import { isAdmin } from "@/lib/auth";
import { Refused } from "@/lib/refused";
import { MAX_VIDEO_BYTES } from "@/lib/upload-check";

// The server's Video rules (spec seam 1). Files go straight from the browser to storage
// through signed URLs; a Video record exists only once its upload is confirmed.


/** Object storage: R2 in production, a fake in tests. */
export type Storage = {
  /** A short-lived URL for a PUT locked to this content type and, if given, this exact size. */
  signPut(key: string, contentType: string, size?: number): Promise<string>;
  /** The stored object's size in bytes, or null if it doesn't exist. */
  sizeOf(key: string): Promise<number | null>;
  remove(keys: string[]): Promise<void>;
};

/** What the browser declares about a file it is about to upload. */
export type Upload = { title: string; size: number; width: number; height: number; duration: number };

// Codec and duration are checked in the browser only (ADR 0002); here the declared numbers only
// need to be sane enough to store and display.
function check(upload: Upload) {
  const whole = (n: unknown, min: number, max: number) => Number.isInteger(n) && (n as number) >= min && (n as number) <= max;
  if (!whole(upload.size, 1, Number.MAX_SAFE_INTEGER)) throw new Refused("The file is empty.");
  if (upload.size > MAX_VIDEO_BYTES) throw new Refused("Videos can be at most 400 MB.");
  if (typeof upload.title !== "string" || !upload.title.trim() || upload.title.length > 100)
    throw new Refused("The title must be 1 to 100 characters.");
  if (!whole(upload.width, 1, 10_000) || !whole(upload.height, 1, 10_000) || !(upload.duration > 0))
    throw new Refused("The Video's size or length couldn't be read.");
}

// The ID is the only handle on an unconfirmed upload: it is unguessable and only returned to the User who started it.
export async function startUpload(storage: Storage, upload: Upload) {
  check(upload);
  const id = randomBytes(8).toString("base64url").slice(0, 10);
  return {
    id,
    fileUrl: await storage.signPut(fileKey(id), "video/mp4", upload.size),
    // shortcut: the thumbnail PUT is locked to its type but not its size; declare and sign its size if abuse ever shows up.
    thumbnailUrl: await storage.signPut(thumbnailKey(id), "image/jpeg"),
  };
}

/** Creates the Video once both objects are stored and the file has the declared size; otherwise deletes what arrived and refuses. */
export async function confirmUpload(storage: Storage, userId: string, id: string, upload: Upload) {
  check(upload);
  if (!isUploadId(id)) throw new Refused("Unknown upload.");
  // Never clean up objects that already belong to a Video.
  if (await findVideo(id)) throw new Refused("This upload is already finished.");
  const keys = [fileKey(id), thumbnailKey(id)];
  const [fileSize, thumbnailSize] = await Promise.all(keys.map((key) => storage.sizeOf(key)));
  if (fileSize !== upload.size || thumbnailSize === null) {
    await storage.remove(keys);
    throw new Refused("The upload didn't finish. Please try again.");
  }
  const [created] = await db
    .insert(video)
    // Only the declared fields: `upload` comes from the browser or Desktop App and could carry another userId, id or createdAt.
    .values({ id, userId, title: upload.title.trim(), size: upload.size, width: upload.width, height: upload.height, duration: upload.duration })
    .returning();
  return created;
}

/** Deletes whatever an unfinished upload stored, so a failed or cancelled upload leaves nothing behind. */
export async function cancelUpload(storage: Storage, id: string) {
  // Same trust as confirmUpload: the unguessable ID is the only handle, and a finished Video is never touched.
  if (!isUploadId(id) || (await findVideo(id))) return;
  await removeObjects(storage, id);
}

/** Removes a Video's file, thumbnail and record. */
export async function deleteVideo(storage: Storage, actor: { id: string; role?: string | null }, id: string) {
  const found = await findVideo(id);
  // Same message whether it doesn't exist or isn't yours, so IDs can't be probed.
  if (!found || (found.userId !== actor.id && !isAdmin(actor))) throw new Refused("Video not found.");
  // Objects first: if storage fails, the record stays and the User can retry.
  await removeObjects(storage, id);
  await db.delete(video).where(eq(video.id, id));
}

/** Removes every Video a User owns: objects first, then records, as deleteVideo does. */
export async function deleteVideosOf(storage: Storage, userId: string) {
  const ids = (await db.select({ id: video.id }).from(video).where(eq(video.userId, userId))).map((v) => v.id);
  // S3 DeleteObjects refuses an empty key list.
  if (ids.length) await storage.remove(ids.flatMap((id) => [fileKey(id), thumbnailKey(id)]));
  await db.delete(video).where(eq(video.userId, userId));
}

/** A User's own Videos, newest first. */
export async function listVideos(userId: string) {
  return (await db.query.video.findMany({ where: eq(video.userId, userId), orderBy: desc(video.createdAt) })).map(withMediaUrls);
}

export async function findVideo(id: string) {
  const found = await db.query.video.findFirst({ where: eq(video.id, id) });
  return found ? withMediaUrls(found) : null;
}

/** A Video row (or any row with its id) with the public URLs of its file and thumbnail. */
export const withMediaUrls = <T extends { id: string }>(row: T) => ({
  ...row,
  fileUrl: mediaUrl(fileKey(row.id)),
  thumbnailUrl: mediaUrl(thumbnailKey(row.id)),
});

/** The 10 random URL-safe characters startUpload hands out; anything else could escape the Video's keys. */
const isUploadId = (id: string) => /^[A-Za-z0-9_-]{10}$/.test(id);
const removeObjects = (storage: Storage, id: string) => storage.remove([fileKey(id), thumbnailKey(id)]);
const fileKey = (id: string) => `${id}/video.mp4`;
const thumbnailKey = (id: string) => `${id}/thumb.jpg`;
/** The public URL of a stored object, served from the R2 custom domain. */
export const mediaUrl = (key: string) => `${process.env.MEDIA_URL ?? "https://videos-cdn.keytoheavensgate.me"}/${key}`;
