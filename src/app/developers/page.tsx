import Link from "next/link";
import Header from "@/components/Header";
import { SITE_URL } from "@/lib/site";
import { ogImage } from "@/lib/seo";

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

const Code = ({ children }: { children: string }) => <pre className="mt-3 overflow-x-auto rounded-xl border border-white/10 bg-black/40 p-4 text-xs leading-relaxed">{children}</pre>;

export default function Developers() {
  const mcp = `${SITE_URL}/api/mcp`;
  return (
    <>
      <Header />
      <main className="mx-auto max-w-4xl px-4 py-12">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan">Developers</p>
        <h1 className="mt-3 text-[clamp(2.2rem,5vw,3.8rem)] font-bold leading-none">API & MCP</h1>
        <p className="mt-4 max-w-2xl text-lg text-zinc-600">Ask your AI assistant “find winning ads for posture correctors and tear down the best one”. ViralOwl does the research with your account and credits.</p>
        <Link href="/app/settings" className="mt-6 inline-block btn-grad rounded-full px-5 py-2.5 font-medium">Create an API key</Link>

        <h2 id="mcp" className="mt-14 scroll-mt-24 text-2xl font-semibold">Connect with MCP</h2>
        <p className="mt-2 text-zinc-600">Endpoint (Streamable HTTP): <code className="text-cyan">{mcp}</code>. ChatGPT and Claude sign in with OAuth, so you do not need a key. Other clients send a key as <code>Authorization: Bearer adr_…</code>.</p>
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
      "headers": { "Authorization": "Bearer adr_YOUR_KEY" }
    }
  }
}`}</Code>
        <h3 className="mt-6 font-semibold">Claude Code</h3>
        <Code>{`claude mcp add --transport http viralowl ${mcp} --header "Authorization: Bearer adr_YOUR_KEY"`}</Code>
        <h3 className="mt-6 font-semibold">Codex (~/.codex/config.toml)</h3>
        <Code>{`[mcp_servers.viralowl]
url = "${mcp}"
bearer_token_env_var = "VIRALOWL_API_KEY"`}</Code>
        <h3 className="mt-6 font-semibold">OpenClaw, Hermes and other MCP agents</h3>
        <p className="mt-2 text-zinc-600">Add a remote (Streamable HTTP) MCP server with the URL <code className="text-cyan">{mcp}</code> and the header <code>Authorization: Bearer adr_YOUR_KEY</code>.</p>
        <p className="mt-3 text-sm text-zinc-500">Tools: search_ads_and_videos, teardown_item, list_teardowns, get_teardown, list_boards, get_board, analyze_landing_page, get_watchlist, get_credits.</p>

        <h2 className="mt-14 text-2xl font-semibold">REST API</h2>
        <Code>{`curl -X POST ${SITE_URL}/api/v1/search \\
  -H "Authorization: Bearer adr_YOUR_KEY" -H "Content-Type: application/json" \\
  -d '{"query":"glow pajama","country":"US"}'`}</Code>
        <div className="mt-6 overflow-x-auto rounded-xl border border-white/10">
          <table className="w-full text-left text-sm">
            <thead className="bg-white/[0.03] text-xs text-zinc-500"><tr><th className="px-4 py-2">Method</th><th className="px-4 py-2">Path</th><th className="px-4 py-2">What it does</th></tr></thead>
            <tbody>{ENDPOINTS.map(([m, p, d]) => <tr key={m + p} className="border-t border-white/10"><td className="px-4 py-2 font-mono text-xs text-cyan">{m}</td><td className="px-4 py-2 font-mono text-xs">{p}</td><td className="px-4 py-2 text-zinc-600">{d}</td></tr>)}</tbody>
          </table>
        </div>
        <p className="mt-4 text-sm text-zinc-500">Errors return JSON <code>{`{ "error": "..." }`}</code> with HTTP 401 (bad key), 402 (out of credits), 429 (daily limit). Keys can be revoked any time in settings.</p>
      </main>
    </>
  );
}
