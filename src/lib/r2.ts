import "server-only";
import { S3Client, PutObjectCommand, GetObjectCommand, HeadObjectCommand, ListObjectsV2Command } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { download } from "@/lib/download";

export const BUCKET = process.env.R2_BUCKET ?? "adradar-media";
let s3: S3Client | null = null;
export const r2 = () =>
  (s3 ??= new S3Client({
    region: "auto",
    endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId: process.env.R2_ACCESS_KEY_ID!, secretAccessKey: process.env.R2_SECRET_ACCESS_KEY! },
  }));

export const r2Enabled = () => Boolean(process.env.R2_ACCOUNT_ID && process.env.R2_ACCESS_KEY_ID && process.env.R2_SECRET_ACCESS_KEY);

export async function exists(key: string) {
  try {
    await r2().send(new HeadObjectCommand({ Bucket: BUCKET, Key: key }));
    return true;
  } catch {
    return false;
  }
}

const GB = 1024 ** 3;
// Free tier is 10 GB: videos stop at R2_VIDEO_CAP_GB, everything (thumbnails) stops at R2_HARD_CAP_GB.
export const HARD_CAP_BYTES = Number(process.env.R2_HARD_CAP_GB ?? "9.5") * GB;
export const VIDEO_CAP_BYTES = Math.min(Number(process.env.R2_VIDEO_CAP_GB ?? "8") * GB, HARD_CAP_BYTES);

export async function bucketBytes() {
  let total = 0;
  let token: string | undefined;
  do {
    const r = await r2().send(new ListObjectsV2Command({ Bucket: BUCKET, ContinuationToken: token }));
    for (const o of r.Contents ?? []) total += o.Size ?? 0;
    token = r.IsTruncated ? r.NextContinuationToken : undefined;
  } while (token);
  return total;
}

export async function backupUrl(url: string, key: string, maxBytes = 60 * 1024 * 1024, capBytes = HARD_CAP_BYTES) {
  if (await exists(key)) return key;
  const used = await bucketBytes();
  if (used >= capBytes) throw new Error("R2 storage cap reached");
  const { bytes, type } = await download(url, { maxBytes, timeoutMs: 60_000 });
  if (used + bytes.length > capBytes) throw new Error("R2 storage cap reached");
  await r2().send(new PutObjectCommand({ Bucket: BUCKET, Key: key, Body: bytes, ContentType: type }));
  return key;
}

export const signedGet = (key: string, seconds = 3600) =>
  getSignedUrl(r2(), new GetObjectCommand({ Bucket: BUCKET, Key: key }), { expiresIn: seconds });
