import { analyzeHook, type HookAnalysis } from "@/lib/ai/gemini";
import { getUser, json } from "@/lib/auth";
import { FREE_PREFIX, runFreeTool } from "@/lib/free";
import { fetchVideoBytes } from "@/lib/media";
import { tiktokVideoByUrl } from "@/lib/sources/tiktok";
import { addSpend } from "@/lib/spend";

export const runtime = "nodejs";
export const maxDuration = 300;

type Stats = { platform: "tiktok" | "youtube"; title?: string; creator?: string; thumbnail?: string; views?: number; likes?: number; comments?: number; shares?: number | null; publishedAt?: string; viewsPerDay?: number; engagementRate?: number };

function youtubeId(u: URL) {
  if (u.hostname === "youtu.be") return u.pathname.slice(1);
  if (/(^|\.)youtube\.com$/.test(u.hostname)) return u.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]{11})/)?.[1] ?? u.searchParams.get("v");
  return null;
}

export async function POST(req: Request) {
  const { url } = await req.json().catch(() => ({}));
  let u: URL;
  try {
    u = new URL(String(url ?? "").trim());
  } catch {
    return json({ error: "Paste a TikTok or YouTube Shorts link" }, 400);
  }
  const yt = youtubeId(u);
  const tiktok = /(^|\.)tiktok\.com$/.test(u.hostname);
  if (!(yt && /^[\w-]{11}$/.test(yt)) && !tiktok) return json({ error: "Only TikTok and YouTube Shorts links are supported" }, 400);
  const key = yt ? `yt:${yt}` : u.href.split("?")[0];

  const r = await runFreeTool<{ analysis: HookAnalysis; stats: Stats }>("hook-analyzer", req, key, async () => {
    if (yt) {
      const { data } = await analyzeHook({ youtubeUrl: `https://www.youtube.com/watch?v=${yt}` }, "YouTube Shorts video", `${FREE_PREFIX}gemini`);
      return { analysis: data, stats: { platform: "youtube", thumbnail: `https://i.ytimg.com/vi/${yt}/hqdefault.jpg` } };
    }
    const { video, costUsd, credits } = await tiktokVideoByUrl(u.href);
    await addSpend(`${FREE_PREFIX}scrapecreators`, costUsd, credits);
    const media = await fetchVideoBytes(video);
    const { data } = await analyzeHook(media, `TikTok by @${video.creator}: ${video.title}`.slice(0, 500), `${FREE_PREFIX}gemini`);
    const days = Math.max(1, (Date.now() - Date.parse(video.publishedAt)) / 86400_000);
    return {
      analysis: data,
      stats: {
        platform: "tiktok", title: video.title, creator: video.creator, thumbnail: video.thumbnail, views: video.views, likes: video.likes,
        comments: video.comments, shares: video.shares, publishedAt: video.publishedAt, viewsPerDay: Math.round(video.views / days),
        engagementRate: video.views ? (video.likes + video.comments + (video.shares ?? 0)) / video.views : 0,
      },
    };
  });
  if ("error" in r) return json({ error: r.error }, r.status);
  const full = Boolean(await getUser(req));
  const a = r.data.analysis;
  const preview = { ...a, improve: a.improve.slice(0, 1), rewrite_hooks: a.rewrite_hooks.slice(0, 1) };
  return json({
    stats: r.data.stats,
    analysis: full ? a : preview,
    locked: full ? 0 : a.improve.length - preview.improve.length + a.rewrite_hooks.length - preview.rewrite_hooks.length,
  });
}
