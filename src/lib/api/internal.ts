import "server-only";
import { POST as searchPOST } from "@/app/api/search/route";
import type { Item } from "@/lib/types";

/** Runs the streaming search handler and collects the SSE events into one JSON result. */
export async function collectSearch(auth: string, query: string, country = "US", limit = 20) {
  const res = await searchPOST(new Request("http://internal/api/search", { method: "POST", headers: { authorization: auth, "content-type": "application/json" }, body: JSON.stringify({ query, country }) }));
  if (!res.headers.get("content-type")?.includes("event-stream")) return { status: res.status, body: await res.json() };
  const text = await res.text();
  const items: Record<string, Item[]> = {};
  const errors: Record<string, string> = {};
  let keywords: string[] = [];
  let cached = false;
  for (const part of text.split("\n\n")) {
    const ev = part.match(/^event: (.*)$/m)?.[1];
    let data;
    try {
      data = JSON.parse(part.match(/^data: ([^\n]*)/m)?.[1] ?? "{}");
    } catch {
      continue;
    }
    if (ev === "items") {
      items[data.platform] = data.items;
      if (data.stale) errors[data.platform] = `Live source unavailable; these are saved results from ${data.stale}`;
    }
    else if (ev === "scores") items[data.platform] = (items[data.platform] ?? []).map((i) => ({ ...i, relevance: data.scores[i.id] ?? i.relevance }));
    else if (ev === "error") errors[data.platform] = data.error;
    else if (ev === "keywords") keywords = data.keywords;
    else if (ev === "done") cached = data.cached;
  }
  const n = Math.min(Math.max(1, Math.floor(limit) || 20), 50);
  for (const k of Object.keys(items)) items[k] = [...items[k]].sort((a, b) => (b.relevance ?? 50) - (a.relevance ?? 50)).slice(0, n);
  return { status: 200, body: { query, country, cached, keywords, errors, results: items } };
}

export const call = (handler: (req: Request, ctx?: never) => Promise<Response>, auth: string, url: string, init: RequestInit = {}, ctx?: unknown) =>
  handler(new Request(`http://internal${url}`, { ...init, headers: { authorization: auth, "content-type": "application/json" } }), ctx as never);
