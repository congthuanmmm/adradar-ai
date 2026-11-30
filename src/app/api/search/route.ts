import { getUser, json } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { addSpend, fallbackGuard, logProviderError, overDailyCap } from "@/lib/spend";
import { readCache, upsertItems, writeCache } from "@/lib/store";
import { META_BUDGET_MS, searchMetaAds } from "@/lib/sources/meta";
import { searchYouTubeShorts } from "@/lib/sources/youtube";
import { searchTikTok } from "@/lib/sources/tiktok";
import { searchReels } from "@/lib/sources/reels";
import { searchFacebookVideos } from "@/lib/sources/facebook";
import { searchTikTokAds } from "@/lib/sources/tiktokAds";
import { expandKeywords, scoreRelevance } from "@/lib/ai/gemini";
import { COUNTRIES } from "@/lib/site";
import { sourceError } from "@/lib/sourceError";
import { viewsPerDay } from "@/lib/scaling";
import type { AdData, Item, Platform, VideoData } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 300;

const SOURCE_TIMEOUT_MS = 90_000;
const PLATFORMS: Platform[] = ["youtube", "meta", "tiktok", "reels", "facebook", "tiktok_ads"];

export async function POST(req: Request) {
  const user = await getUser(req);
  if (!user) return json({ error: "Sign in to search" }, 401);
  const body = await req.json().catch(() => ({}));
  const query = String(body?.query ?? "").trim().slice(0, 80);
  const country = String(body?.country ?? "US");
  if (query.length < 2) return json({ error: "Enter a product or niche" }, 400);
  if (!COUNTRIES.some((c) => c.code === country)) return json({ error: "Unsupported country" }, 400);

  const cached = new Map(await Promise.all(PLATFORMS.map(async (p) => [p, await readCache(p, query, country)] as const)));
  const missing = PLATFORMS.filter((p) => !cached.get(p));

  const cappedAtStart = missing.length > 0 && await overDailyCap();
  const cappedSaved = new Map(cappedAtStart ? await Promise.all(missing.map(async (p) => [p, await readCache(p, query, country, true)] as const)) : []);
  if (cappedAtStart && missing.length === PLATFORMS.length && ![...cappedSaved.values()].some((r) => r?.items.length)) {
    return json({ error: "Daily data budget reached. Please try again tomorrow." }, 429);
  }
  if (missing.length && !cappedAtStart) {
    const { data: left, error } = await supabaseAdmin.rpc("consume_credit", { p_user: user.id, p_kind: "search" });
    if (error) return json({ error: "Could not check search credits. Please try again." }, 503);
    if (left === null) return json({ error: "You are out of search credits", code: "NO_CREDITS" }, 402);
  }

  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(ctl) {
      const send = (event: string, data: unknown) => {
        try {
          // U+2028/U+2029 are valid in JSON but end a line for SSE parsers and JS regex, so they go out escaped.
          ctl.enqueue(enc.encode(`event: ${event}\ndata: ${JSON.stringify(data).replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029")}\n\n`));
        } catch {}
      };
      let total = 0;
      const sources: Record<string, unknown> = {};

      for (const p of PLATFORMS) {
        const c = cached.get(p);
        if (c) {
          send("items", { platform: p, items: c.items, cached: true });
          sources[p] = { cached: true, count: c.items.length };
        }
      }

      let keywords: string[] = [];
      if (missing.length && !cappedAtStart) {
        let timer: ReturnType<typeof setTimeout> | undefined;
        try {
          keywords = await Promise.race([expandKeywords(query), new Promise<string[]>((res) => { timer = setTimeout(() => res([]), 15_000); })]);
        } catch {}
        finally { clearTimeout(timer); }
        send("keywords", { keywords });
      }
      const capped = cappedAtStart || (missing.length > 0 && await overDailyCap());
      const extra = keywords[0];

      const sendSavedOrError = async (p: Platform, error: string) => {
        const saved = cappedAtStart ? cappedSaved.get(p) : await readCache(p, query, country, true).catch(() => null);
        if (saved?.items.length) send("items", { platform: p, items: saved.items, cached: true, stale: saved.savedAt });
        else send("error", { platform: p, error });
      };

      const score = async (items: Item[]) => {
        try {
          const scores = await scoreRelevance(query, items.map((i) => ({
            id: i.id,
            text: i.kind === "ad" ? `${(i.data as AdData).pageName}: ${(i.data as AdData).title ?? ""} ${(i.data as AdData).body}` : (i.data as VideoData).title,
          })));
          return Object.fromEntries(scores);
        } catch {
          return {};
        }
      };

      const delivered = new Set<Platform>();
      const tasks = missing.map(async (p) => {
        if (capped) {
          sources[p] = { error: "Daily data budget reached" };
          await sendSavedOrError(p, "Daily data budget reached. Try again tomorrow.");
          return;
        }
        let timer: ReturnType<typeof setTimeout> | undefined;
        let timedOut = false;
        const tooSlow = new Promise<never>((_, rej) => {
          timer = setTimeout(() => {
            timedOut = true;
            rej(new Error("Source took too long"));
          }, p === "meta" ? META_BUDGET_MS : SOURCE_TIMEOUT_MS);
        });
        try {
          await Promise.race([fetchSource(p, () => timedOut), tooSlow]);
        } catch (e) {
          const msg = (e as Error).message;
          if (!delivered.has(p)) {
            sources[p] = { error: msg };
            await Promise.all([logProviderError(p, msg).catch(() => {}), sendSavedOrError(p, sourceError(msg))]);
          }
        } finally {
          clearTimeout(timer);
        }
      });

      async function fetchSource(p: Platform, timedOut: () => boolean) {
        {
          let list: (AdData | VideoData)[] = [];
          let cost = 0;
          let provider = p as string;
          const meta: Record<string, unknown> = {};
          if (p === "meta") {
            const r = await searchMetaAds(query, country);
            list = r.ads; cost = r.costUsd; provider = "apify-meta";
            await addSpend(provider, cost);
          } else if (p === "youtube") {
            const runs = await Promise.allSettled([query, extra].filter(Boolean).map((k) => searchYouTubeShorts(k!, country)));
            const primary = runs[0];
            const successes = runs.flatMap((r) => r.status === "fulfilled" ? [r.value] : []);
            if (!successes.length && primary.status === "rejected") throw primary.reason;
            const seen = new Set<string>();
            list = successes.flatMap((r) => r.videos).filter((v) => !seen.has(v.externalId) && seen.add(v.externalId)).sort((a, b) => b.views - a.views);
            await addSpend("youtube", 0, successes.reduce((s, r) => s + r.units, 0));
          } else if (p === "reels") {
            const r = await searchReels(query);
            list = r.videos; cost = r.costUsd; provider = "apify-reels";
            await addSpend(provider, cost);
          } else if (p === "facebook") {
            const r = await searchFacebookVideos(query);
            list = r.videos; cost = r.costUsd; provider = "apify-facebook";
            await addSpend(provider, cost);
          } else if (p === "tiktok_ads") {
            const r = await searchTikTokAds(query, country, 20, keywords.find((k) => k.split(" ").length <= 2));
            list = r.ads; cost = r.costUsd; provider = "apify-tiktok-ads";
            meta.keywordMatch = r.matched;
            await addSpend(provider, cost);
          } else {
            const guard = await fallbackGuard();
            const main = await searchTikTok(query, country, 2, !guard.tripped);
            await fallbackGuard(main.provider !== "scrapecreators");
            const all = [...main.videos];
            cost = main.costUsd; provider = main.provider;
            let credits = main.credits;
            if (main.fallbackReason) meta.fallbackReason = main.fallbackReason;
            if (extra && !timedOut() && main.provider === "scrapecreators") {
              try {
                const more = await searchTikTok(extra, country, 1, false);
                all.push(...more.videos); cost += more.costUsd; credits += more.credits;
              } catch {}
            }
            const seen = new Set<string>();
            list = all.filter((v) => !seen.has(v.externalId) && seen.add(v.externalId)).sort((a, b) => b.views - a.views);
            await addSpend(provider, cost, credits);
          }
          total += cost;
          if (p !== "meta" && p !== "tiktok_ads") list = [...(list as VideoData[])].sort((a, b) => viewsPerDay(b) - viewsPerDay(a));
          const items = await upsertItems(p, list.slice(0, 40));
          if (timedOut()) {
            await writeCache(p, query, country, items, cost, { ...meta, provider, keywords });
            return;
          }
          send("items", { platform: p, items, cached: false, provider });
          delivered.add(p);
          sources[p] = { provider, count: items.length, cost };
          const scores = items.length ? await score(items) : {};
          if (!timedOut() && Object.keys(scores).length) send("scores", { platform: p, scores });
          await writeCache(p, query, country, items, cost, { ...meta, scores, provider, keywords });
        }
      }
      await Promise.all(tasks);

      let refunded = false;
      if (missing.length && !cappedAtStart && delivered.size === 0) {
        const { error } = await supabaseAdmin.rpc("refund_credit", { p_user: user.id, p_kind: "search" });
        refunded = !error;
      }
      await supabaseAdmin.from("searches").insert({
        user_id: user.id, query, country, keywords, cached: missing.length === 0, cost_usd: total, sources,
      });
      send("done", { cached: missing.length === 0, refunded });
      try {
        ctl.close();
      } catch {}
    },
  });
  return new Response(stream, { headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-store", Connection: "keep-alive" } });
}
