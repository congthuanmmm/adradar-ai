export type WatchKind = "domain" | "page" | "keyword";

const PRIVATE_HOST = /^(localhost|0\.|127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|\[)|\.(local|internal|localhost)$/i;

/** Normalizes a user-supplied landing URL; rejects non-http(s), private and local hosts. */
export function parsePublicUrl(raw: unknown) {
  try {
    const u = new URL(String(raw ?? "").trim().replace(/^(?!https?:\/\/)/i, "https://"));
    if (!/^https?:$/.test(u.protocol) || !u.hostname.includes(".") || PRIVATE_HOST.test(u.hostname) || u.username || u.password) return null;
    ["fbclid", "gclid", "ttclid"].forEach((k) => u.searchParams.delete(k));
    return u.toString();
  } catch {
    return null;
  }
}

/** Normalizes user input to a watch target: a domain, a numeric Facebook Page ID, or a keyword. */
export function parseTarget(raw: string): { kind: WatchKind; value: string; label: string } | null {
  const v = raw.trim().slice(0, 120);
  if (v.length < 2) return null;
  const page =
    v.match(/facebook\.com\/(?:.*[?&]view_all_page_id=|profile\.php\?id=|(?:people|pages)\/[^/?#]+\/)(\d{5,})/)?.[1] ?? (/^\d{6,}$/.test(v) ? v : null);
  if (page) return { kind: "page", value: page, label: `Page ${page}` };
  const handle = v.match(/facebook\.com\/(?!(?:ads|people|pages|groups|watch|share|reel|events|marketplace|profile\.php)(?:[/?#]|$))([A-Za-z0-9.\-]{2,80})/i)?.[1];
  if (handle) {
    const name = handle.replace(/[.\-]+/g, " ").trim();
    return { kind: "keyword", value: name.toLowerCase(), label: name };
  }
  const dom = v.replace(/^https?:\/\//i, "").replace(/^www\./i, "").split(/[/?#]/)[0].toLowerCase();
  if (/(^|\.)(facebook|fb|instagram)\.com$/.test(dom)) return null;
  if (/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(dom) && !/\s/.test(v)) return { kind: "domain", value: dom, label: dom };
  return { kind: "keyword", value: v.toLowerCase(), label: v };
}
