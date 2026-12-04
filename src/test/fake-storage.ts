import { confirmUpload, startUpload, type Storage } from "@/lib/videos";

/** Object storage in memory. Signed URLs are `https://r2.test/<key>?signed`; `put` stores a size at one, as an upload would. */
export function fakeStorage() {
  const objects = new Map<string, number>();
  const signed = new Map<string, { contentType: string; size?: number }>();
  const storage: Storage = {
    async signPut(key, contentType, size) {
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
  const put = (signedUrl: string, size: number) => objects.set(new URL(signedUrl).pathname.slice(1), size);
  return { storage, objects, signed, put };
}

export type FakeStorage = ReturnType<typeof fakeStorage>;

const upload = { title: "Clutch", size: 1000, width: 1920, height: 1080, duration: 5 };

/** Uploads and confirms a Video for this User, as the browser would. */
export async function uploaded(fake: FakeStorage, userId: string, title = upload.title) {
  const started = await startUpload(fake.storage, upload);
  fake.put(started.fileUrl, upload.size);
  fake.put(started.thumbnailUrl, 50);
  return confirmUpload(fake.storage, userId, started.id, { ...upload, title });
}
