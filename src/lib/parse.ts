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

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

/** Parses Facebook's "281K views" style counts. */
export function parseCount(s: string) {
  const m = s.replace(/,/g, "").match(/([\d.]+)\s*([KMB])?/i);
  if (!m) return 0;
  return Math.round(Number(m[1]) * ({ k: 1e3, m: 1e6, b: 1e9 }[(m[2] ?? "").toLowerCase()] ?? 1));
}

/** Parses Facebook's relative post time ("Nov 21", "Mar 6, 2025", "3 days ago", "Yesterday") into a date. */
export function parseFbDate(s: string, now = new Date()): Date | null {
  const t = s.trim().toLowerCase();
  const ago = t.match(/(\d+|an?|about an?)\s*(minute|hour|day|week)s?\s+ago/);
  if (ago) {
    const n = /^\d+$/.test(ago[1]) ? Number(ago[1]) : 1;
    const unit = { minute: 6e4, hour: 36e5, day: 864e5, week: 6048e5 }[ago[2] as "minute"];
    return new Date(now.getTime() - n * unit);
  }
  if (t.startsWith("yesterday")) return new Date(now.getTime() - 864e5);
  if (t.startsWith("today") || /^just now/.test(t)) return now;
  const md = t.match(/^([a-z]{3})[a-z]*\s+(\d{1,2})(?:,\s*(\d{4}))?/);
  if (!md || !MONTHS.includes(md[1])) return null;
  const year = md[3] ? Number(md[3]) : now.getUTCFullYear();
  const d = new Date(Date.UTC(year, MONTHS.indexOf(md[1]), Number(md[2])));
  if (!md[3] && d.getTime() > now.getTime() + 864e5) d.setUTCFullYear(year - 1);
  return d;
}
