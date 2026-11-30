import { DeleteObjectsCommand, HeadObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import type { Storage } from "@/lib/videos";

const env = (name: string) => {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set`);
  return value;
};

let client: S3Client | undefined;
const s3 = () =>
  (client ??= new S3Client({
    region: "auto",
    // Buckets with a jurisdiction (e.g. "us", "eu") live on their own endpoint.
    endpoint: `https://${[env("R2_ACCOUNT_ID"), process.env.R2_JURISDICTION].filter(Boolean).join(".")}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId: env("R2_ACCESS_KEY_ID"), secretAccessKey: env("R2_SECRET_ACCESS_KEY") },
    // Default checksums add query parameters a browser PUT can't satisfy.
    requestChecksumCalculation: "WHEN_REQUIRED",
  }));

/** The Video bucket on Cloudflare R2. */
export const r2: Storage = {
  signPut: (key, contentType, size) =>
    getSignedUrl(s3(), new PutObjectCommand({ Bucket: env("R2_BUCKET"), Key: key, ContentType: contentType, ContentLength: size }), {
      expiresIn: 3600,
      signableHeaders: new Set(size === undefined ? ["content-type"] : ["content-type", "content-length"]),
    }),
  async sizeOf(key) {
    try {
      return (await s3().send(new HeadObjectCommand({ Bucket: env("R2_BUCKET"), Key: key }))).ContentLength ?? null;
    } catch (e) {
      if ((e as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode === 404) return null;
      throw e;
    }
  },
  async remove(keys) {
    await s3().send(
      new DeleteObjectsCommand({ Bucket: env("R2_BUCKET"), Delete: { Objects: keys.map((Key) => ({ Key })), Quiet: true } }),
    );
  },
};
