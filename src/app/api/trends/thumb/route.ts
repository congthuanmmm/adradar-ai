import { r2Enabled, signedGet } from "@/lib/r2";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const k = new URL(req.url).searchParams.get("k") ?? "";
  if (!/^trends\/[\w-]+\.jpg$/.test(k) || !r2Enabled()) return new Response("Not found", { status: 404 });
  return new Response(null, {
    status: 302,
    headers: { Location: await signedGet(k, 7 * 86400), "Cache-Control": "public, max-age=86400, s-maxage=86400" },
  });
}
