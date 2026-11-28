import "server-only";
import { S3Client, PutObjectCommand, GetObjectCommand, HeadObjectCommand } from "@aws-sdk/client-s3";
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

export async function backupUrl(url: string, key: string, maxBytes = 60 * 1024 * 1024) {
  if (await exists(key)) return key;
  const { bytes, type } = await download(url, { maxBytes, timeoutMs: 60_000 });
  await r2().send(new PutObjectCommand({ Bucket: BUCKET, Key: key, Body: bytes, ContentType: type }));
  return key;
}

export const signedGet = (key: string, seconds = 3600) =>
  getSignedUrl(r2(), new GetObjectCommand({ Bucket: BUCKET, Key: key }), { expiresIn: seconds });
