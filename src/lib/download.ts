import "server-only";
import https from "node:https";
import http from "node:http";

export async function download(url: string, opts: { headers?: Record<string, string>; maxBytes: number; timeoutMs?: number }, redirects = 4): Promise<{ bytes: Buffer; type: string }> {
  return new Promise((resolve, reject) => {
    const lib = url.startsWith("https:") ? https : http;
    const req = lib.get(url, { family: 4, headers: { "User-Agent": "Mozilla/5.0", ...opts.headers }, timeout: opts.timeoutMs ?? 30_000 }, (res) => {
      const code = res.statusCode ?? 0;
      if (code >= 300 && code < 400 && res.headers.location && redirects > 0) {
        res.resume();
        return resolve(download(new URL(res.headers.location, url).toString(), opts, redirects - 1));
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
    req.on("timeout", () => req.destroy(new Error("timeout")));
    req.on("error", reject);
  });
}
