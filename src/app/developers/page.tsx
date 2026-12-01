import Link from "next/link";
import Header from "@/components/Header";
import { LEGAL, SITE_URL } from "@/lib/site";
import { ogImage } from "@/lib/seo";
import DataTable from "@/components/marketing/DataTable";

const title = "ViralOwl API & MCP: ad research for Claude, ChatGPT, Codex and Cursor";
const description = "Connect ViralOwl to Claude, ChatGPT, Codex, Cursor or any MCP agent, or call the REST API to search running ads and viral videos, run AI teardowns and export swipe boards.";
export const metadata = { title, description, alternates: { canonical: "/developers" }, openGraph: { title, description, url: "/developers", images: [ogImage(title)] } };

const ENDPOINTS: [string, string, string][] = [
  ["GET", "/api/v1/me", "Plan and remaining credits"],
  ["POST", "/api/v1/search", "{ query, country, limit? } → top results per source (default 20, max 50): Meta ads, TikTok ads, TikTok, Shorts and Reels (1 search credit unless cached)"],
  ["GET", "/api/v1/teardowns", "Your and your team's teardowns (?id= for one)"],
  ["POST", "/api/v1/teardowns", "{ itemId } → AI teardown (1 teardown credit)"],
  ["POST", "/api/v1/landing", "{ url } → landing page analysis (1 teardown credit)"],
  ["GET", "/api/v1/boards", "Your and team boards"],
  ["GET", "/api/v1/boards/:id", "Items on a board"],
  ["GET", "/api/v1/boards/:id/export", "Board as CSV"],
  ["GET", "/api/v1/watchlist", "Tracked competitors and alerts"],
];

const LIMITS: [string, string][] = [
  ["Search (POST /api/v1/search)", "1 search credit. Free if every source is already cached (20-48 h cache). Refunded if every uncached source fails. limit 1-50 results per source (default 20, MCP default 10)."],
  ["AI teardown (POST /api/v1/teardowns)", "1 teardown credit. Free if you or your team already tore down the item. Refunded if the AI step fails."],
  ["Landing page analysis (POST /api/v1/landing)", "1 teardown credit. Refunded on failure."],
  ["Reads (me, boards, teardowns, landing, watchlist, CSV export)", "No credits. List endpoints return the 50 most recent teardowns or analyses."],
  ["Free trial", "3 search credits and 2 teardown credits per new account."],
  ["Daily platform budget", "Searches and AI jobs return 429 when the platform-wide daily data or AI budget is reached. Retry after 00:00 UTC."],
  ["Watchlist", "Up to 3 tracked competitors per account."],
  ["API keys", "Up to 5 active keys per account."],
  ["MCP batches", "Up to 20 JSON-RPC messages per request."],
  ["Timeouts", "Search and teardown requests can take up to 300 s, landing analysis up to 120 s. Set client timeouts accordingly."],
];

const ERRORS: [string, string, string][] = [
  ["200", "Success", "All endpoints"],
  ["400", "Invalid input: short query, unsupported country, invalid URL, missing board name, watchlist full or duplicate", "search, landing, boards, watchlist"],
  ["401", "Missing, invalid or revoked API key or OAuth token", "All endpoints"],
  ["402", "Out of search or teardown credits (code NO_CREDITS)", "search, teardowns, landing"],
  ["404", "Item or board not found, or not shared with you", "teardowns, boards/:id, boards/:id/export"],
  ["422", "Item has no downloadable video (for example Facebook organic videos)", "teardowns"],
  ["429", "Platform-wide daily data or AI budget reached", "search, teardowns, landing"],
  ["500", "Unexpected database error", "boards"],
  ["502", "AI provider or landing page fetch failed; your credit was refunded", "teardowns, landing"],
];

const MCP_ERRORS: [string, string][] = [
  ["HTTP 401 / -32001", "No valid OAuth token or API key. The WWW-Authenticate header points to the OAuth metadata."],
  ["HTTP 400 / -32700", "Request body is not valid JSON"],
  ["HTTP 400 / -32600", "Batch larger than 20 messages"],
  ["-32601", "Unknown JSON-RPC method"],
  ["-32602", "Unknown tool name"],
  ["HTTP 202", "Notification accepted (no response body)"],
  ["HTTP 405", "GET is not supported; use POST"],
];

const Code = ({ children }: { children: string }) => <pre className="mt-3 overflow-x-auto rounded-xl border border-white/10 bg-black/40 p-4 text-xs leading-relaxed">{children}</pre>;

export default function Developers() {
  const mcp = `${SITE_URL}/api/mcp`;
  return (
    <>
      <Header />
      <main className="mx-auto max-w-4xl px-4 py-12 [&_code]:[overflow-wrap:anywhere]">
        <p className="eyebrow text-cyan">Developers</p>
        <h1 className="mt-3 text-[clamp(2.2rem,5vw,3.8rem)] font-bold leading-none">API & MCP</h1>
        <p className="mt-4 max-w-2xl text-lg text-zinc-600">Ask your AI assistant “find winning ads for posture correctors and tear down the best one”. ViralOwl does the research with your account and credits.</p>
        <Link href="/app/settings" className="mt-6 inline-block btn-grad rounded-full px-5 py-2.5 font-medium">Create an API key</Link>

        <h2 id="mcp" className="mt-14 scroll-mt-24 text-2xl font-semibold">Connect with MCP</h2>
        <p className="mt-2 text-zinc-600">Endpoint (Streamable HTTP): <code className="text-cyan">{mcp}</code>. ChatGPT and Claude sign in with OAuth, so you do not need a key. Other clients send a key as <code>Authorization: Bearer vo_…</code>.</p>
        <h3 className="mt-6 font-semibold">ChatGPT (Plus, Pro, Business)</h3>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-zinc-600">
          <li>Settings → Apps &amp; Connectors → Advanced settings → turn on Developer mode.</li>
          <li>Create connector: name it ViralOwl, paste <code className="text-cyan">{mcp}</code>, choose OAuth.</li>
          <li>Sign in to ViralOwl and click Allow. Then pick ViralOwl from the + menu in a chat.</li>
        </ol>
        <h3 className="mt-6 font-semibold">Claude (claude.ai)</h3>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-zinc-600">
          <li>Settings → Connectors → Add custom connector.</li>
          <li>Paste <code className="text-cyan">{mcp}</code>, then Connect, sign in to ViralOwl and click Allow.</li>
        </ol>
        <h3 className="mt-6 font-semibold">Claude Desktop / Cursor (mcp.json)</h3>
        <Code>{`{
  "mcpServers": {
    "viralowl": {
      "url": "${mcp}",
      "headers": { "Authorization": "Bearer vo_YOUR_KEY" }
    }
  }
}`}</Code>
        <h3 className="mt-6 font-semibold">Claude Code</h3>
        <Code>{`claude mcp add --transport http viralowl ${mcp} --header "Authorization: Bearer vo_YOUR_KEY"`}</Code>
        <h3 className="mt-6 font-semibold">Codex (~/.codex/config.toml)</h3>
        <Code>{`[mcp_servers.viralowl]
url = "${mcp}"
bearer_token_env_var = "VIRALOWL_API_KEY"`}</Code>
        <h3 className="mt-6 font-semibold">OpenClaw, Hermes and other MCP agents</h3>
        <p className="mt-2 text-zinc-600">Add a remote (Streamable HTTP) MCP server with the URL <code className="text-cyan">{mcp}</code> and the header <code>Authorization: Bearer vo_YOUR_KEY</code>.</p>
        <p className="mt-3 text-sm text-zinc-500">Tools: search_ads_and_videos, teardown_item, list_teardowns, get_teardown, list_boards, get_board, analyze_landing_page, get_watchlist, create_brief, create_board, save_to_board, add_to_watchlist, get_credits.</p>

        <h2 className="mt-14 text-2xl font-semibold">REST API</h2>
        <Code>{`curl -X POST ${SITE_URL}/api/v1/search \\
  -H "Authorization: Bearer vo_YOUR_KEY" -H "Content-Type: application/json" \\
  -d '{"query":"glow pajama","country":"US"}'`}</Code>
        <p className="mt-3 text-sm text-zinc-500">Send your key as <code>Authorization: Bearer vo_YOUR_KEY</code> or <code>x-api-key: vo_YOUR_KEY</code>. OpenAPI 3.1 spec: <a href="/api/v1/openapi.json" className="text-cyan hover:underline">{`${SITE_URL}/api/v1/openapi.json`}</a></p>
        <DataTable head={["Method", "Path", "What it does"]} mono={[0, 1]} rows={ENDPOINTS.map(([m, p, d]) => [m, p, d])} />

        <h2 id="examples" className="mt-14 scroll-mt-24 text-2xl font-semibold">Code examples</h2>
        <p className="mt-2 text-zinc-600">Search, tear down the top TikTok result, then check your remaining credits.</p>
        <h3 className="mt-6 font-semibold">cURL</h3>
        <Code>{`# Search (1 search credit unless cached)
curl -X POST ${SITE_URL}/api/v1/search \\
  -H "Authorization: Bearer vo_YOUR_KEY" -H "Content-Type: application/json" \\
  -d '{"query":"posture corrector","country":"US","limit":10}'

# AI teardown of an item id from the search results (1 teardown credit)
curl -X POST ${SITE_URL}/api/v1/teardowns \\
  -H "Authorization: Bearer vo_YOUR_KEY" -H "Content-Type: application/json" \\
  -d '{"itemId":"ITEM_ID"}'

# Read the teardown, credits and export a board as CSV
curl "${SITE_URL}/api/v1/teardowns?id=TEARDOWN_ID" -H "Authorization: Bearer vo_YOUR_KEY"
curl ${SITE_URL}/api/v1/me -H "Authorization: Bearer vo_YOUR_KEY"
curl -o board.csv ${SITE_URL}/api/v1/boards/BOARD_ID/export -H "Authorization: Bearer vo_YOUR_KEY"`}</Code>
        <h3 className="mt-6 font-semibold">JavaScript (fetch)</h3>
        <Code>{`const BASE = "${SITE_URL}/api/v1";
const headers = { Authorization: "Bearer vo_YOUR_KEY", "Content-Type": "application/json" };

async function call(path, init = {}) {
  const res = await fetch(BASE + path, { headers, ...init });
  const body = await res.json();
  if (!res.ok) throw new Error(\`\${res.status}: \${body.error}\`);
  return body;
}

const search = await call("/search", { method: "POST", body: JSON.stringify({ query: "posture corrector", country: "US", limit: 10 }) });
const top = search.results.tiktok?.[0];
if (top) {
  const { id } = await call("/teardowns", { method: "POST", body: JSON.stringify({ itemId: top.id }) });
  const { teardowns } = await call(\`/teardowns?id=\${id}\`);
  console.log(teardowns[0].result.summary);
}
console.log(await call("/me"));`}</Code>
        <h3 className="mt-6 font-semibold">Python (requests)</h3>
        <Code>{`import requests

BASE = "${SITE_URL}/api/v1"
s = requests.Session()
s.headers["Authorization"] = "Bearer vo_YOUR_KEY"

r = s.post(f"{BASE}/search", json={"query": "posture corrector", "country": "US", "limit": 10}, timeout=300)
r.raise_for_status()
top = (r.json()["results"].get("tiktok") or [None])[0]

if top:
    t = s.post(f"{BASE}/teardowns", json={"itemId": top["id"]}, timeout=300)
    if t.status_code == 402:
        print("Out of teardown credits")
    else:
        t.raise_for_status()
        teardown = s.get(f"{BASE}/teardowns", params={"id": t.json()["id"]}).json()["teardowns"][0]
        print(teardown["result"]["summary"])

print(s.get(f"{BASE}/me").json())`}</Code>

        <h2 id="rate-limits" className="mt-14 scroll-mt-24 text-2xl font-semibold">Rate limits and credits</h2>
        <p className="mt-2 text-zinc-600">There is no per-minute request limit. API and MCP requests use the same credits as the web app, so your credit balance is the limit. Check it with <code>GET /api/v1/me</code>.</p>
        <DataTable head={["Action", "Cost and limits"]} rows={LIMITS} />

        <h2 id="errors" className="mt-14 scroll-mt-24 text-2xl font-semibold">Error codes</h2>
        <p className="mt-2 text-zinc-600">REST errors return JSON <code>{`{ "error": "message" }`}</code>; out-of-credit errors also include <code>{`"code": "NO_CREDITS"`}</code>. The CSV export returns plain-text errors.</p>
        <DataTable head={["HTTP status", "Meaning", "Returned by"]} mono={[0]} rows={ERRORS} />
        <h3 className="mt-6 font-semibold">MCP (<code>/api/mcp</code>)</h3>
        <p className="mt-2 text-zinc-600">MCP uses JSON-RPC 2.0. Tool failures (for example out of credits) come back as a normal result with <code>isError: true</code> and the error JSON as text.</p>
        <DataTable head={["Code", "Meaning"]} mono={[0]} rows={MCP_ERRORS} />
        <p className="mt-6 text-sm text-zinc-500">Keys can be revoked any time in settings. Questions: <a href={`mailto:${LEGAL.email}`} className="text-cyan hover:underline">{LEGAL.email}</a>.</p>
      </main>
    </>
  );
}
