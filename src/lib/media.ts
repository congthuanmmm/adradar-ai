import "server-only";
import { download } from "@/lib/download";
import type { AdData, VideoData } from "@/lib/types";

const MAX_BYTES = 100 * 1024 * 1024;

export async function fetchVideoBytes(d: AdData | VideoData) {
  if (!d.videoUrl) throw new Error("This item has no downloadable video");
  try {
    const { bytes, type } = await download(d.videoUrl, {
      maxBytes: MAX_BYTES,
      timeoutMs: 60_000,
      headers: { Referer: d.platform === "tiktok" ? "https://www.tiktok.com/" : "https://www.facebook.com/" },
    });
    return { bytes, mime: type.startsWith("video/") ? type : "video/mp4" };
  } catch (e) {
    const m = (e as Error).message;
    if (m === "file too large") throw new Error("Video is larger than 100 MB");
    throw new Error(`Video link expired or unavailable (${m}). Run the search again to refresh it.`);
  }
}
