import { COUNTRIES, SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` });
const jsonBody = (schema: unknown, example?: unknown) => ({ required: true, content: { "application/json": { schema, ...(example ? { example } : {}) } } });
const ok = (description: string, schema: unknown) => ({ description, content: { "application/json": { schema } } });
const err = (description: string) => ({ description, content: { "application/json": { schema: ref("Error") } } });
const E = {
  400: err("Invalid input"),
  401: err("Missing, invalid or revoked API key or OAuth token"),
  402: err("Out of credits (code NO_CREDITS)"),
  404: err("Not found or not accessible to you"),
  422: err("Item cannot be torn down (no downloadable video)"),
  429: err("Platform-wide daily data or AI budget reached; retry after 00:00 UTC"),
  500: err("Unexpected server error"),
  502: err("Upstream AI or page fetch failed; the credit was refunded"),
};
const obj = (properties: Record<string, unknown>, required?: string[]) => ({ type: "object", properties, ...(required ? { required } : {}) });
const id = { name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } };

const spec = {
  openapi: "3.1.0",
  info: {
    title: "ViralOwl API",
    version: "1.0.0",
    description: "Search running Meta and TikTok ads and viral short videos, run AI teardowns and landing page analyses, and read your swipe boards and watchlist. Requests use the same credits as the web app. MCP clients use the JSON-RPC endpoint at /api/mcp instead.",
    contact: { name: "ViralOwl support", email: "support@viralowl.app", url: `${SITE_URL}/contact` },
    termsOfService: `${SITE_URL}/terms`,
  },
  servers: [{ url: SITE_URL }],
  security: [{ bearer: [] }, { apiKey: [] }],
  externalDocs: { description: "Developer guide", url: `${SITE_URL}/developers` },
  paths: {
    "/api/v1/me": {
      get: { operationId: "getMe", summary: "Plan and remaining credits", responses: { 200: ok("Account", ref("Me")), 401: E[401] } },
    },
    "/api/v1/search": {
      post: {
        operationId: "search", summary: "Search ads and viral videos",
        description: "Searches every source for a product or niche and returns the most relevant results per source. Uses 1 search credit unless every source is cached (20-48 h). The credit is refunded if every uncached source fails.",
        requestBody: jsonBody(obj({ query: { type: "string", minLength: 2, maxLength: 80, description: "Product or niche" }, country: { type: "string", enum: COUNTRIES.map((c) => c.code), default: "US" }, limit: { type: "integer", minimum: 1, maximum: 50, default: 20, description: "Max results per source" } }, ["query"]), { query: "glow pajama", country: "US", limit: 10 }),
        responses: { 200: ok("Results grouped by source", ref("SearchResult")), 400: E[400], 401: E[401], 402: E[402], 429: E[429] },
      },
    },
    "/api/v1/teardowns": {
      get: {
        operationId: "listTeardowns", summary: "List teardowns",
        description: "Your and your team's 50 most recent teardowns, one teardown with ?id=, or the teardowns of items on a board with ?board=.",
        parameters: [{ name: "id", in: "query", schema: { type: "string", format: "uuid" } }, { name: "board", in: "query", schema: { type: "string", format: "uuid" } }],
        responses: { 200: ok("Teardowns", obj({ teardowns: { type: "array", items: ref("Teardown") } })), 401: E[401] },
      },
      post: {
        operationId: "createTeardown", summary: "Run an AI teardown",
        description: "Tears down an item id returned by search. Uses 1 teardown credit. If you or your team already tore down the item, the existing id is returned with reused: true and no credit is used.",
        requestBody: jsonBody(obj({ itemId: { type: "string", format: "uuid" } }, ["itemId"])),
        responses: { 200: ok("Teardown id", obj({ id: { type: "string", format: "uuid" }, reused: { type: "boolean" } }, ["id"])), 401: E[401], 402: E[402], 404: E[404], 422: E[422], 429: E[429], 502: E[502] },
      },
    },
    "/api/v1/landing": {
      get: {
        operationId: "listLandingAnalyses", summary: "List landing page analyses",
        parameters: [{ name: "id", in: "query", schema: { type: "string", format: "uuid" } }],
        responses: { 200: ok("Analyses", obj({ analyses: { type: "array", items: ref("LandingAnalysis") } })), 401: E[401] },
      },
      post: {
        operationId: "analyzeLanding", summary: "Analyze a landing page",
        description: "AI review of a public landing page: offer, price, structure, trust elements and gaps. Uses 1 teardown credit, refunded on failure.",
        requestBody: jsonBody(obj({ url: { type: "string", format: "uri" } }, ["url"]), { url: "https://example.com/product" }),
        responses: { 200: ok("Analysis id", obj({ id: { type: "string", format: "uuid" } }, ["id"])), 400: E[400], 401: E[401], 402: E[402], 429: E[429], 502: E[502] },
      },
    },
    "/api/v1/boards": {
      get: { operationId: "listBoards", summary: "List your and your team's boards", responses: { 200: ok("Boards", obj({ boards: { type: "array", items: ref("Board") }, team: { type: ["object", "null"], properties: { id: { type: "string" }, name: { type: "string" } } } })), 401: E[401] } },
      post: {
        operationId: "createBoard", summary: "Create a board",
        requestBody: jsonBody(obj({ name: { type: "string", maxLength: 60 }, shared: { type: "boolean", description: "Share with your team" } }, ["name"])),
        responses: { 200: ok("Board", obj({ board: ref("Board") })), 400: E[400], 401: E[401], 500: E[500] },
      },
    },
    "/api/v1/boards/{id}": {
      get: { operationId: "getBoard", summary: "Board and its items", parameters: [id], responses: { 200: ok("Board", obj({ board: ref("Board"), items: { type: "array", items: ref("BoardItem") } })), 401: E[401], 404: E[404] } },
    },
    "/api/v1/boards/{id}/export": {
      get: {
        operationId: "exportBoard", summary: "Export a board as CSV", parameters: [id],
        responses: { 200: { description: "CSV file", content: { "text/csv": { schema: { type: "string" } } } }, 401: { description: "Unauthorized (plain text)" }, 404: { description: "Not found (plain text)" } },
      },
    },
    "/api/v1/watchlist": {
      get: { operationId: "getWatchlist", summary: "Tracked competitors and latest alerts", responses: { 200: ok("Watchlist", obj({ watches: { type: "array", items: ref("Watch") }, alerts: { type: "array", items: ref("Alert") }, max: { type: "integer" }, unread: { type: "integer" } })), 401: E[401] } },
      post: {
        operationId: "addWatch", summary: "Track a competitor",
        description: "Adds a domain, Facebook Page link or ID, or keyword. Up to 3 per account.",
        requestBody: jsonBody(obj({ target: { type: "string" } }, ["target"]), { target: "example.com" }),
        responses: { 200: ok("Watch", obj({ watch: ref("Watch") })), 400: E[400], 401: E[401] },
      },
      delete: {
        operationId: "removeWatch", summary: "Stop tracking a competitor",
        parameters: [{ name: "id", in: "query", required: true, schema: { type: "string", format: "uuid" } }],
        responses: { 200: ok("Removed", obj({ ok: { type: "boolean" } })), 401: E[401] },
      },
    },
  },
  components: {
    securitySchemes: {
      bearer: { type: "http", scheme: "bearer", description: "API key (vo_...) from Settings, or an OAuth access token" },
      apiKey: { type: "apiKey", in: "header", name: "x-api-key" },
    },
    schemas: {
      Error: obj({ error: { type: "string" }, code: { type: "string", enum: ["NO_CREDITS"] } }, ["error"]),
      Me: obj({ email: { type: "string" }, admin: { type: "boolean" }, plan: { type: "string" }, search_credits: { type: "integer" }, teardown_credits: { type: "integer" } }),
      Item: obj({ id: { type: "string", format: "uuid" }, kind: { type: "string", enum: ["ad", "video"] }, platform: { type: "string", enum: ["meta", "tiktok_ads", "tiktok", "youtube", "reels", "facebook"] }, data: { type: "object", description: "Source-specific fields (page name, days running, views, URLs, ...)" }, relevance: { type: "number" } }, ["id", "kind", "platform", "data"]),
      SearchResult: obj({ query: { type: "string" }, country: { type: "string" }, cached: { type: "boolean" }, keywords: { type: "array", items: { type: "string" } }, errors: { type: "object", additionalProperties: { type: "string" } }, results: { type: "object", additionalProperties: { type: "array", items: ref("Item") } } }),
      Teardown: obj({ id: { type: "string", format: "uuid" }, item_id: { type: "string", format: "uuid" }, user_id: { type: "string" }, created_at: { type: "string", format: "date-time" }, result: { type: "object", description: "Hook, transcript, storyboard, angle, formula, summary" }, items: { type: "object" } }),
      LandingAnalysis: obj({ id: { type: "string", format: "uuid" }, url: { type: "string" }, screenshot_url: { type: ["string", "null"] }, data: { type: "object" }, created_at: { type: "string", format: "date-time" } }),
      BoardItem: obj({ item_id: { type: "string", format: "uuid" }, tags: { type: "array", items: { type: "string" } }, note: { type: ["string", "null"] }, media_key: { type: ["string", "null"] }, thumb_key: { type: ["string", "null"] }, created_at: { type: "string", format: "date-time" }, items: ref("Item"), thumbUrl: { type: ["string", "null"], description: "Signed thumbnail URL" }, videoUrl: { type: ["string", "null"], description: "Signed cached video URL" } }),
      Board: obj({ id: { type: "string", format: "uuid" }, name: { type: "string" }, share_slug: { type: ["string", "null"] }, created_at: { type: "string", format: "date-time" }, team_id: { type: ["string", "null"] }, mine: { type: "boolean" } }),
      Watch: obj({ id: { type: "string", format: "uuid" }, kind: { type: "string" }, value: { type: "string" }, label: { type: ["string", "null"] }, last_checked_at: { type: ["string", "null"] }, last_snapshot: {}, created_at: { type: "string" } }),
      Alert: obj({ id: { type: "string" }, watch_id: { type: "string" }, kind: { type: "string" }, title: { type: "string" }, detail: {}, created_at: { type: "string" }, read_at: { type: ["string", "null"] } }),
    },
  },
};

export function GET() {
  return new Response(JSON.stringify(spec, null, 2), { headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=3600", "Access-Control-Allow-Origin": "*" } });
}
