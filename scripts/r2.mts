// R2 helper (ticket 01). Reads R2_* and APP_URL from .env.local.
//   npm run r2 -- cors              allow browser PUT uploads from APP_URL and localhost:3000
//   npm run r2 -- put <file> [key]  upload .mp4/.jpg/.exe with the right Content-Type (multipart, so >300 MB works)
//   npm run r2 -- rm <key>...       delete objects
import { createReadStream, statSync } from "node:fs";
import { basename, extname } from "node:path";
import { DeleteObjectCommand, PutBucketCorsCommand, S3Client } from "@aws-sdk/client-s3";
import { Upload } from "@aws-sdk/lib-storage";

const env = (name: string) => process.env[name] || (console.error(`${name} is not set`), process.exit(1));
const bucket = env("R2_BUCKET");
const s3 = new S3Client({
  region: "auto",
  // Buckets with a jurisdiction (e.g. "us", "eu") live on their own endpoint.
  endpoint: `https://${[env("R2_ACCOUNT_ID"), process.env.R2_JURISDICTION].filter(Boolean).join(".")}.r2.cloudflarestorage.com`,
  credentials: { accessKeyId: env("R2_ACCESS_KEY_ID"), secretAccessKey: env("R2_SECRET_ACCESS_KEY") },
});
const contentTypes: Record<string, string> = {
  ".mp4": "video/mp4",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  // The Desktop App's installer (release.ps1 in bastias1/keytoheavensgate-video-desktop).
  ".exe": "application/vnd.microsoft.portable-executable",
};

const [command, ...args] = process.argv.slice(2);
if (command === "cors") {
  // The local dev server uploads straight to R2 too.
  const origins = [env("APP_URL"), "http://localhost:3000"];
  await s3.send(
    new PutBucketCorsCommand({
      Bucket: bucket,
      CORSConfiguration: {
        CORSRules: [
          {
            AllowedOrigins: origins,
            AllowedMethods: ["PUT"],
            AllowedHeaders: ["content-type", "content-length"],
            MaxAgeSeconds: 3600,
          },
        ],
      },
    }),
  );
  console.log(`CORS set on ${bucket}: PUT from ${origins.join(", ")}`);
} else if (command === "put" && args[0]) {
  const [file, key = basename(file)] = args;
  const contentType = contentTypes[extname(file).toLowerCase()];
  if (!contentType) throw new Error(`Unknown file type: ${file} (expected .mp4, .jpg or .exe)`);
  const size = statSync(file).size;
  const upload = new Upload({
    client: s3,
    params: {
      Bucket: bucket,
      Key: key,
      Body: createReadStream(file),
      ContentType: contentType,
      // A new release replaces the installer under the same key, so the CDN mustn't keep serving the old one.
      CacheControl: contentType === contentTypes[".exe"] ? "no-cache" : undefined,
    },
  });
  upload.on("httpUploadProgress", (p) => process.stdout.write(`\r${Math.round(((p.loaded ?? 0) / size) * 100)}%`));
  await upload.done();
  console.log(`\nUploaded ${key} (${(size / 1e6).toFixed(1)} MB, ${contentType}) → ${env("MEDIA_URL")}/${key}`);
} else if (command === "rm" && args.length) {
  for (const key of args) await s3.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
  console.log(`Deleted ${args.join(", ")}`);
} else {
  console.error("Usage: npm run r2 -- cors | put <file> [key] | rm <key>...");
  process.exit(1);
}
