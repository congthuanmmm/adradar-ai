import { getUser, json } from "@/lib/auth";
import { CORS, originOf } from "@/lib/oauth";
import { call, collectSearch } from "@/lib/api/internal";
import { GET as meGET } from "@/app/api/me/route";
import { GET as boardsGET, POST as boardsPOST } from "@/app/api/boards/route";
import { POST as boardItemsPOST } from "@/app/api/boards/[id]/items/route";
import { POST as briefPOST } from "@/app/api/brief/route";
import { GET as boardGET } from "@/app/api/boards/[id]/route";
import { GET as teardownGET, POST as teardownPOST } from "@/app/api/teardown/route";
import { POST as landingPOST, GET as landingGET } from "@/app/api/landing/route";
import { GET as watchGET, POST as watchPOST } from "@/app/api/watchlist/route";

export const runtime = "nodejs";
export const maxDuration = 300;

const obj = (properties: Record<string, unknown>, required: string[] = []) => ({ type: "object", properties, required });
const TOOLS = [
  { name: "search_ads_and_videos", description: "Search running Meta ads, TikTok Creative Center ads and viral TikTok/YouTube Shorts/Instagram Reels (last 7 days) and, on paid plans, Facebook Reels (last 90 days) for a product or niche. Uses 1 search credit unless cached.", inputSchema: obj({ query: { type: "string", description: "Product or niche, e.g. 'posture corrector'" }, country: { type: "string", description: "ISO country code, default US" }, limit: { type: "integer", description: "Max results per source, 1-50, default 10" } }, ["query"]) },
  { name: "teardown_item", description: "AI teardown (hook, transcript, storyboard, angle, formula) of an item id returned by search. Only works on items with teardownAvailable: true (Facebook organic videos are view-only). Uses 1 teardown credit.", inputSchema: obj({ item_id: { type: "string" } }, ["item_id"]) },
  { name: "list_teardowns", description: "List your recent teardowns with summaries.", inputSchema: obj({}) },
  { name: "get_teardown", description: "Full teardown by id.", inputSchema: obj({ id: { type: "string" } }, ["id"]) },
  { name: "list_boards", description: "List your swipe boards (and team boards).", inputSchema: obj({}) },
  { name: "get_board", description: "Items saved on a board.", inputSchema: obj({ id: { type: "string" } }, ["id"]) },
  { name: "analyze_landing_page", description: "AI review of an ad landing page: offer, price, structure, trust elements, gaps. Uses 1 teardown credit.", inputSchema: obj({ url: { type: "string" } }, ["url"]) },
  { name: "get_watchlist", description: "Competitor watchlist with latest alerts.", inputSchema: obj({}) },
  { name: "create_brief", description: "Write a creative brief (8 hooks, shot-by-shot script, ad copy) for YOUR product from a teardown id. Product facts come only from what you pass; missing facts stay as [placeholders]. Subject to the daily brief limit.", inputSchema: obj({ teardown_id: { type: "string" }, product_name: { type: "string" }, benefits: { type: "string", description: "Key benefits and features, comma separated" }, audience: { type: "string" }, price: { type: "string" } }, ["teardown_id", "product_name", "benefits"]) },
  { name: "create_board", description: "Create a swipe board. Returns its id.", inputSchema: obj({ name: { type: "string" } }, ["name"]) },
  { name: "save_to_board", description: "Save an item id returned by search to a swipe board.", inputSchema: obj({ board_id: { type: "string" }, item_id: { type: "string" }, tags: { type: "array", items: { type: "string" } } }, ["board_id", "item_id"]) },
  { name: "add_to_watchlist", description: "Track a competitor: a domain (brand.com), a Facebook Page link or id, or a keyword. You get alerts when new ads appear.", inputSchema: obj({ target: { type: "string" } }, ["target"]) },
  { name: "get_credits", description: "Remaining search and teardown credits.", inputSchema: obj({}) },
];

const DROP = ["videoUrl", "pageAvatar", "reachEstimate", "publisherPlatforms"];
const isItemData = (x: unknown): x is { platform: string; externalId: string; videoUrl?: string } =>
  !!x && typeof x === "object" && !Array.isArray(x) && typeof (x as { platform?: unknown }).platform === "string" && "externalId" in x;
const slim = (v: unknown) =>
  JSON.stringify(v, (k, x) => {
    if (DROP.includes(k)) return undefined;
    if (isItemData(x) && !("teardownAvailable" in x)) return { ...x, teardownAvailable: x.platform === "youtube" || !!x.videoUrl };
    return x;
  });
const MAX_TEXT = 90_000;
const LIST_KEYS = ["items", "boards", "teardowns", "analyses", "watches"];

/** Serializes a tool result under MAX_TEXT by dropping trailing entries of known lists (search results, board items, list_* tools) instead of cutting JSON mid-string. */
function toText(body: unknown): { text: string; tooLarge?: true } {
  let text = slim(body);
  if (text.length <= MAX_TEXT || !body || typeof body !== "object") return text.length <= MAX_TEXT ? { text } : { text: JSON.stringify({ error: "Result too large" }), tooLarge: true };
  const b = body as Record<string, unknown>;
  const nested = b.results && typeof b.results === "object" && !Array.isArray(b.results);
  const lists = { ...((nested ? b.results : b) as Record<string, unknown>) };
  const keys = Object.keys(lists).filter((k) => Array.isArray(lists[k]) && (nested || LIST_KEYS.includes(k)));
  const build = () => slim(nested ? { ...b, results: lists, truncated: true } : { ...lists, truncated: true });
  while (text.length > MAX_TEXT) {
    const longest = keys.sort((x, y) => (lists[y] as unknown[]).length - (lists[x] as unknown[]).length)[0];
    if (!longest || (lists[longest] as unknown[]).length === 0) return { text: JSON.stringify({ error: "Result too large" }), tooLarge: true };
    lists[longest] = (lists[longest] as unknown[]).slice(0, -1);
    text = build();
  }
  return { text };
}

async function runTool(name: string, a: Record<string, string> & { tags?: string[] }, auth: string) {
  const read = async (r: Response) => ({ status: r.status, body: await r.json() });
  switch (name) {
    case "search_ads_and_videos": return collectSearch(auth, a.query ?? "", a.country ?? "US", Number(a.limit ?? 10));
    case "teardown_item": {
      const r = await read(await call(teardownPOST, auth, "/api/teardown", { method: "POST", body: JSON.stringify({ itemId: a.item_id }) }));
      return r.body.id ? read(await call(teardownGET, auth, `/api/teardown?id=${r.body.id}`)) : r;
    }
    case "list_teardowns": {
      const r = await read(await call(teardownGET, auth, "/api/teardown"));
      return { status: r.status, body: (r.body.teardowns ?? []).map((t: { id: string; created_at: string; result: { summary: string; angle: string } }) => ({ id: t.id, created_at: t.created_at, angle: t.result.angle, summary: t.result.summary })) };
    }
    case "get_teardown": return read(await call(teardownGET, auth, `/api/teardown?id=${encodeURIComponent(a.id ?? "")}`));
    case "list_boards": return read(await call(boardsGET, auth, "/api/boards"));
    case "get_board": return read(await call(boardGET as never, auth, `/api/boards/${a.id}`, {}, { params: Promise.resolve({ id: a.id ?? "" }) }));
    case "analyze_landing_page": {
      const r = await read(await call(landingPOST, auth, "/api/landing", { method: "POST", body: JSON.stringify({ url: a.url }) }));
      return r.body.id ? read(await call(landingGET, auth, `/api/landing?id=${r.body.id}`)) : r;
    }
    case "get_watchlist": return read(await call(watchGET, auth, "/api/watchlist"));
    case "create_brief": return read(await call(briefPOST, auth, "/api/brief", { method: "POST", body: JSON.stringify({ teardownId: a.teardown_id, product: { name: a.product_name, benefits: a.benefits, audience: a.audience, price: a.price } }) }));
    case "create_board": return read(await call(boardsPOST, auth, "/api/boards", { method: "POST", body: JSON.stringify({ name: a.name }) }));
    case "save_to_board": return read(await call(boardItemsPOST as never, auth, `/api/boards/${a.board_id}/items`, { method: "POST", body: JSON.stringify({ itemId: a.item_id, tags: a.tags }) }, { params: Promise.resolve({ id: a.board_id ?? "" }) }));
    case "add_to_watchlist": return read(await call(watchPOST, auth, "/api/watchlist", { method: "POST", body: JSON.stringify({ target: a.target }) }));
    case "get_credits": return read(await call(meGET, auth, "/api/me"));
    default: return null;
  }
}

type Rpc = { jsonrpc: "2.0"; id?: string | number | null; method: string; params?: Record<string, unknown> };

async function handle(m: Rpc, auth: string) {
  const ok = (result: unknown) => ({ jsonrpc: "2.0", id: m.id ?? null, result });
  const err = (code: number, message: string) => ({ jsonrpc: "2.0", id: m.id ?? null, error: { code, message } });
  switch (m.method) {
    case "initialize":
      return ok({ protocolVersion: (m.params?.protocolVersion as string) ?? "2025-06-18", capabilities: { tools: { listChanged: false } }, serverInfo: { name: "viralowl", version: "1.0.0" }, instructions: "Ad and viral-video research. Search first, then tear down promising item ids." });
    case "ping": return ok({});
    case "tools/list": return ok({ tools: TOOLS });
    case "tools/call": {
      const p = m.params as { name: string; arguments?: Record<string, string> };
      const r = await runTool(p?.name, p?.arguments ?? {}, auth);
      if (!r) return err(-32602, `Unknown tool ${p?.name}`);
      const t = toText(r.body);
      return ok({ content: [{ type: "text", text: t.text }], isError: r.status >= 400 || !!t.tooLarge });
    }
    default:
      return m.method?.startsWith("notifications/") ? null : err(-32601, "Method not found");
  }
}

export async function POST(req: Request) {
  const user = await getUser(req);
  if (!user)
    return new Response(JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32001, message: "Connect with OAuth or add your ViralOwl API key as a Bearer token" } }), {
      status: 401,
      headers: { "Content-Type": "application/json", "WWW-Authenticate": `Bearer resource_metadata="${originOf(req)}/.well-known/oauth-protected-resource"`, ...CORS },
    });
  const auth = req.headers.get("authorization") ?? `Bearer ${req.headers.get("x-api-key")}`;
  const body = await req.json().catch(() => null);
  if (!body) return withCors(json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }, 400));
  if (Array.isArray(body) && body.length > 20) return withCors(json({ jsonrpc: "2.0", id: null, error: { code: -32600, message: "Batch too large (max 20)" } }, 400));
  let out;
  if (Array.isArray(body)) {
    out = [];
    for (const m of body as Rpc[]) out.push(await handle(m, auth));
    out = out.filter(Boolean);
  } else out = await handle(body, auth);
  if (!out || (Array.isArray(out) && !out.length)) return new Response(null, { status: 202, headers: CORS });
  return withCors(json(out));
}

function withCors(res: Response) {
  for (const [k, v] of Object.entries(CORS)) res.headers.set(k, v);
  return res;
}

export async function GET() {
  return new Response("ViralOwl MCP endpoint. POST JSON-RPC with Authorization: Bearer <OAuth token or API key>.", { status: 405, headers: { Allow: "POST", ...CORS } });
}

export const OPTIONS = () => new Response(null, { status: 204, headers: CORS });
