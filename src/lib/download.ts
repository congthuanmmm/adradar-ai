import "server-only";
import { lookup } from "node:dns/promises";
import https from "node:https";
import http from "node:http";
import { isPublicMediaAddress } from "./mediaAddress";

type DownloadOptions = { headers?: Record<string, string>; maxBytes: number; timeoutMs?: number };

export function download(url: string, opts: DownloadOptions) {
  return downloadPublic(new URL(url), opts, 4, AbortSignal.timeout(opts.timeoutMs ?? 30_000));
}

async function downloadPublic(url: URL, opts: DownloadOptions, redirects: number, signal: AbortSignal): Promise<{ bytes: Buffer; type: string }> {
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) throw new Error("Invalid media URL");
  const { address } = await lookup(url.hostname, { family: 4 });
  if (!isPublicMediaAddress(address)) throw new Error("Media must be hosted at a public address");
  return new Promise((resolve, reject) => {
    const lib = url.protocol === "https:" ? https : http;
    const req = lib.get(url, {
      family: 4,
      // Pin the checked address; keep the original hostname for Host and TLS.
      lookup: (_host, _options, cb) => cb(null, address, 4),
      headers: { "User-Agent": "Mozilla/5.0", ...opts.headers },
      signal,
    }, (res) => {
      const code = res.statusCode ?? 0;
      if (code >= 300 && code < 400 && res.headers.location && redirects > 0) {
        res.resume();
        try {
          return resolve(downloadPublic(new URL(res.headers.location, url), opts, redirects - 1, signal));
        } catch (error) {
          return reject(error);
        }
      }
      if (code !== 200) {
        res.resume();
        return reject(new Error(`HTTP ${code}`));
      }
      const chunks: Buffer[] = [];
      let size = 0;
      res.on("data", (c: Buffer) => {
        size += c.length;
        if (size > opts.maxBytes) {
          req.destroy();
          reject(new Error("file too large"));
        } else chunks.push(c);
      });
      res.on("end", () => resolve({ bytes: Buffer.concat(chunks), type: String(res.headers["content-type"] ?? "application/octet-stream") }));
      res.on("error", reject);
    });
    req.on("error", reject);
  });
}
