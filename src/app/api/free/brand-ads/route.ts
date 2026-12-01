import { getUser, json } from "@/lib/auth";
import { FREE_PREFIX, runFreeTool } from "@/lib/free";
import { pagesRunningMap, scaleLabel } from "@/lib/scaling";
import { COUNTRIES } from "@/lib/site";
import { searchMetaAds } from "@/lib/sources/meta";
import { addSpend } from "@/lib/spend";
import type { AdData } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 180;
const SHOW = 6;

/** Accepts a domain, a Facebook Page/Ad Library URL, a numeric Page ID or a brand name. */
function parse(input: string): { pageId?: string; query?: string; domain?: string } {
  const s = input.trim();
  if (/^\d{6,20}$/.test(s)) return { pageId: s };
  let u: URL | null = null;
  try {
    u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
  } catch {}
  if (u && /(^|\.)(facebook|fb)\.com$/.test(u.hostname)) {
    const id = u.searchParams.get("view_all_page_id") ?? u.searchParams.get("id") ?? u.pathname.match(/(?:^\/|-)(\d{6,20})\/?$/)?.[1];
    if (id && /^\d+$/.test(id)) return { pageId: id };
    const name = u.pathname.split("/").filter(Boolean)[0];
    return name && !["ads", "pages", "profile.php"].includes(name) ? { query: name.replace(/[._-]+/g, " ") } : {};
  }
  if (u && /\.[a-z]{2,}$/i.test(u.hostname) && !/\s/.test(s)) {
    const domain = u.hostname.replace(/^www\./, "").toLowerCase();
    return { query: domain, domain };
  }
  return s.length >= 2 ? { query: s.slice(0, 80) } : {};
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const q = parse(String(body.query ?? ""));
  const country = COUNTRIES.some((c) => c.code === body.country) ? (body.country as string) : "US";
  if (!q.pageId && !q.query) return json({ error: "Enter a domain, Facebook Page link or brand name" }, 400);

  const r = await runFreeTool<AdData[]>("brand-ads", req, `${country}:${q.pageId ? `page:${q.pageId}` : `q:${q.query}`}`, async () => {
    const { ads, costUsd } = await searchMetaAds(q.query ?? "", country, 40, q.pageId, false);
    await addSpend(`${FREE_PREFIX}apify`, costUsd, ads.length);
    const host = (l?: string) => {
      try {
        return new URL(l!).hostname.toLowerCase();
      } catch {
        return "";
      }
    };
    const own = q.domain ? ads.filter((a) => { const h = host(a.linkUrl); return h === q.domain || h.endsWith(`.${q.domain}`); }) : [];
    return own.length ? own : ads;
  });
  if ("error" in r) return json({ error: r.error }, r.status);
  const ads = r.data;
  const pages = pagesRunningMap(ads);
  const labeled = ads.map((a) => ({ ...a, videoUrl: undefined, pagesRunning: pages.get(a.externalId) ?? 1, label: scaleLabel(a, pages.get(a.externalId)) }));
  const full = Boolean(await getUser(req));
  return json({
    summary: {
      total: ads.length,
      pages: new Set(ads.map((a) => a.pageId)).size,
      avgDays: ads.length ? Math.round(ads.reduce((s, a) => s + a.daysRunning, 0) / ads.length) : 0,
      scaling: labeled.filter((a) => a.label === "Scaling").length,
      video: ads.filter((a) => a.format === "VIDEO").length,
    },
    ads: full ? labeled : labeled.slice(0, SHOW),
    locked: full ? 0 : Math.max(0, labeled.length - SHOW),
  });
}
