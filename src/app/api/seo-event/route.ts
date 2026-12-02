import { z } from "zod";
import { isSeoSource, SEO_CHANNELS, SEO_STAGES } from "@/lib/seoEvents";

const seoEvent = z.object({
  flow: z.enum(["watchlist", "brief", "trends"]),
  stage: z.enum(SEO_STAGES),
  source: z.string().max(70),
  channel: z.enum(SEO_CHANNELS),
  firstSave: z.boolean().optional(),
}).strict();

export async function POST(req: Request) {
  if (req.headers.get("sec-fetch-site") === "cross-site") return new Response(null, { status: 403 });
  const parsed = seoEvent.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return new Response(null, { status: 400 });
  const { flow, stage, source, channel, firstSave } = parsed.data;
  if (!isSeoSource(flow, source)) return new Response(null, { status: 400 });

  console.info(JSON.stringify({
    event: "seo_funnel",
    flow, stage, source, channel,
    firstSave: flow === "watchlist" && stage === "completed" && firstSave === true,
  }));
  return new Response(null, { status: 204 });
}
