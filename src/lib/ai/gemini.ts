import "server-only";
import { GoogleGenAI, Type, type Schema, type Part } from "@google/genai";
import { addSpend } from "@/lib/spend";

const MODEL = process.env.GEMINI_MODEL ?? "gemini-3.5-flash";
const FAST = process.env.GEMINI_FAST_MODEL ?? "gemini-3.5-flash-lite";
// USD per 1M tokens [input, output]; estimates, adjust when pricing changes.
const PRICE: Record<string, [number, number]> = {
  "gemini-3.5-flash": [0.3, 2.5],
  "gemini-3.5-flash-lite": [0.1, 0.4],
};

let studioClient: GoogleGenAI | null = null;
let vertexClient: GoogleGenAI | null | undefined;
/** Gemini API (AI Studio key). Also the only client that can use the Files API. */
const studio = () => (studioClient ??= new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! }));
/** Vertex AI via a service-account JSON (raw or base64) in GOOGLE_VERTEX_SA_JSON; null when not configured. */
const vertex = () => {
  if (vertexClient !== undefined) return vertexClient;
  const raw = process.env.GOOGLE_VERTEX_SA_JSON?.trim();
  if (!raw) return (vertexClient = null);
  try {
    const credentials = JSON.parse(raw.startsWith("{") ? raw : Buffer.from(raw, "base64").toString("utf8"));
    vertexClient = new GoogleGenAI({
      vertexai: true, project: process.env.VERTEX_PROJECT ?? credentials.project_id, location: process.env.VERTEX_LOCATION ?? "global",
      googleAuthOptions: { credentials, scopes: ["https://www.googleapis.com/auth/cloud-platform"] },
    });
  } catch {
    vertexClient = null;
  }
  return vertexClient;
};
const studioFile = (parts: Part[]) => parts.some((p) => p.fileData?.fileUri?.includes("generativelanguage.googleapis.com"));

const busy = (e: unknown) => /503|429|UNAVAILABLE|high demand|overloaded|RESOURCE_EXHAUSTED/i.test(String((e as Error)?.message ?? e));

const OPENAI_MODEL = process.env.OPENAI_MODEL ?? "gpt-4.1-mini";

function toJsonSchema(s: Schema): Record<string, unknown> {
  const out: Record<string, unknown> = { type: String(s.type).toLowerCase() };
  if (s.description) out.description = s.description;
  if (s.enum) out.enum = s.enum;
  if (s.items) out.items = toJsonSchema(s.items);
  if (s.properties) {
    out.properties = Object.fromEntries(Object.entries(s.properties).map(([k, v]) => [k, toJsonSchema(v)]));
    out.required = Object.keys(s.properties);
    out.additionalProperties = false;
  }
  return out;
}

/** Text-only backup when Gemini is overloaded. */
async function openaiFallback<T>(parts: Part[], schema: Schema, system: string, provider: string) {
  const r = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: OPENAI_MODEL,
      temperature: 0.4,
      messages: [{ role: "system", content: system }, { role: "user", content: parts.map((p) => p.text).join("\n\n") }],
      response_format: { type: "json_schema", json_schema: { name: "result", strict: true, schema: toJsonSchema(schema) } },
    }),
    signal: AbortSignal.timeout(90_000),
  });
  if (!r.ok) throw new Error(`AI unavailable (${r.status})`);
  const j = await r.json();
  const cost = ((j.usage?.prompt_tokens ?? 0) * 0.4 + (j.usage?.completion_tokens ?? 0) * 1.6) / 1e6;
  await addSpend(provider === "gemini" ? "openai" : provider.replace("gemini", "openai"), cost, j.usage?.total_tokens ?? 0);
  return { data: JSON.parse(j.choices[0].message.content) as T, costUsd: cost };
}

async function generate<T>(preferred: string, parts: Part[], schema: Schema, system: string, provider = "gemini") {
  const chain: [string, number][] = preferred === FAST ? [[FAST, 90_000], [FAST, 90_000]] : [[preferred, 45_000], [FAST, 120_000]];
  let res;
  let via = "studio";
  let skipVertex = false;
  let model = preferred;
  for (let i = 0; i < chain.length; i++) {
    const [m, timeout] = chain[i];
    model = m;
    const call = (c: GoogleGenAI) => c.models.generateContent({
      model,
      contents: [{ role: "user", parts }],
      config: { systemInstruction: system, responseMimeType: "application/json", responseSchema: schema, temperature: 0.4, abortSignal: AbortSignal.timeout(timeout) },
    });
    try {
      const v = studioFile(parts) || skipVertex ? null : vertex();
      if (v) {
        try {
          res = await call(v);
          via = "vertex";
        } catch (e) {
          if (!process.env.GEMINI_API_KEY) throw e;
          // A timeout already used this step's budget: retry on the Gemini API key in the next step, not now.
          if (/abort|timeout/i.test(`${(e as Error)?.name} ${String(e)}`)) {
            skipVertex = true;
            throw e;
          }
          console.error("vertex failed, using Gemini API", String((e as Error)?.message ?? e).slice(0, 200));
          res = await call(studio());
          via = "studio";
        }
      } else {
        res = await call(studio());
        via = "studio";
      }
      break;
    } catch (e) {
      const retryable = busy(e) || (e as Error)?.name === "AbortError" || (e as Error)?.name === "TimeoutError" || /abort|timeout/i.test(String(e));
      if (!retryable || i === chain.length - 1) {
        if (retryable && process.env.OPENAI_API_KEY && parts.every((p) => "text" in p)) return openaiFallback<T>(parts, schema, system, provider);
        throw e;
      }
    }
  }
  if (!res) throw new Error("AI unavailable");
  const u = res.usageMetadata;
  const [pin, pout] = PRICE[model] ?? [0.3, 2.5];
  const cost = ((u?.promptTokenCount ?? 0) * pin + ((u?.candidatesTokenCount ?? 0) + (u?.thoughtsTokenCount ?? 0)) * pout) / 1e6;
  await addSpend(via === "vertex" ? provider.replace("gemini", "vertex") : provider, cost, (u?.totalTokenCount ?? 0));
  if (!res.text?.trim()) throw new Error("AI returned an empty response");
  return { data: JSON.parse(res.text) as T, costUsd: cost };
}

export async function expandKeywords(query: string) {
  const { data } = await generate<{ keywords: string[] }>(
    FAST,
    [{ text: `Product or niche: "${query}"` }],
    { type: Type.OBJECT, properties: { keywords: { type: Type.ARRAY, items: { type: Type.STRING } } }, required: ["keywords"] },
    "You expand an ecommerce product/niche into 5 short English search keywords that buyers and short-form creators actually use (synonyms, problem-based phrases, popular hashtag words). Order by expected search volume. 1-4 words each, lowercase, no hashtags, no duplicates of the input.",
  );
  return [...new Set(data.keywords.map((k) => k.trim().toLowerCase()).filter((k) => k && k !== query.toLowerCase()))].slice(0, 5);
}

/** Picks the closest of `names` for a product or niche, or null when none fits. */
export async function pickIndustry(query: string, names: readonly string[]) {
  const { data } = await generate<{ industry: string }>(
    FAST,
    [{ text: `Product or niche: "${query}"` }],
    { type: Type.OBJECT, properties: { industry: { type: Type.STRING, enum: [...names, "None"] } }, required: ["industry"] },
    "Pick the TikTok ads industry an advertiser selling this product or niche would choose. Answer None only if nothing fits.",
  );
  return names.includes(data.industry) ? data.industry : null;
}

export async function scoreRelevance(query: string, items: { id: string; text: string }[]) {
  if (!items.length) return new Map<string, number>();
  const { data } = await generate<{ scores: { id: string; score: number }[] }>(
    FAST,
    [{ text: `Target product/niche: "${query}". Target language: English.\n\n${items.map((i) => `[${i.id}] ${i.text.slice(0, 220).replace(/\s+/g, " ")}`).join("\n")}` }],
    {
      type: Type.OBJECT,
      properties: { scores: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { id: { type: Type.STRING }, score: { type: Type.INTEGER } }, required: ["id", "score"] } } },
      required: ["scores"],
    },
    "Score each item 0-100 for how relevant it is to the target product/niche for an ad researcher. Penalize (score < 30) items not in English, or that only share a keyword but are about a different product. Return every id.",
  );
  return new Map(data.scores.map((s) => [s.id, Math.max(0, Math.min(100, s.score))]));
}

export type Teardown = {
  summary: string;
  hook: { visual: string; verbal: string; text_overlay: string; why_it_works: string; score?: number; rewrites?: string[] };
  transcript: { t: string; text: string }[];
  storyboard: { t: string; shot: string; dialogue: string; purpose: string }[];
  pain_points: string[];
  objections: string[];
  selling_points: string[];
  offer: string;
  angle: string;
  pacing: { avg_shot_seconds: number; caption_style: string; voice: string; music: string };
  replicable_formula: string;
};

const str = { type: Type.STRING };
const strArr = { type: Type.ARRAY, items: str };
const hookProps = {
  visual: str, verbal: str, text_overlay: str, why_it_works: str,
  score: { type: Type.INTEGER, description: "0-100 strength of the first 3 seconds at stopping the scroll" },
  rewrites: { type: Type.ARRAY, items: str, description: "Exactly 3 alternative opening hooks (spoken line, max 14 words) that keep the same mechanic" },
};
const HOOK_RULES = "Score the hook honestly (most hooks land 40-75) and write 3 rewritten hooks that keep the same mechanic with new words.";
const teardownSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    summary: str,
    hook: { type: Type.OBJECT, properties: hookProps, required: ["visual", "verbal", "text_overlay", "why_it_works", "score", "rewrites"] },
    transcript: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { t: str, text: str }, required: ["t", "text"] } },
    storyboard: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { t: str, shot: str, dialogue: str, purpose: str }, required: ["t", "shot", "dialogue", "purpose"] } },
    pain_points: strArr, objections: strArr, selling_points: strArr, offer: str,
    angle: { type: Type.STRING, description: "e.g. Problem-Agitate-Solve, Before/After, Skeptic Review, Founder Story, ASMR Demo, Unboxing, Listicle" },
    pacing: { type: Type.OBJECT, properties: { avg_shot_seconds: { type: Type.NUMBER }, caption_style: str, voice: { type: Type.STRING, description: "real creator / AI voiceover / no voice" }, music: str }, required: ["avg_shot_seconds", "caption_style", "voice", "music"] },
    replicable_formula: str,
  },
  required: ["summary", "hook", "transcript", "storyboard", "pain_points", "objections", "selling_points", "offer", "angle", "pacing", "replicable_formula"],
};

type VideoInput = { youtubeUrl?: string; bytes?: Buffer; mime?: string };

export async function teardownVideo(video: VideoInput, context: string) {
  return withVideo(video, (media) => generateTeardown(media, context));
}

async function withVideo<T>(video: VideoInput, run: (media: Part) => Promise<T>) {
  let media: Part;
  let uploaded: string | undefined;
  const mime = video.mime ?? "video/mp4";
  if (video.youtubeUrl) media = { fileData: { fileUri: video.youtubeUrl, mimeType: "video/mp4" } };
  else if (video.bytes!.length <= 15 * 1024 * 1024) media = { inlineData: { data: video.bytes!.toString("base64"), mimeType: mime } };
  else {
    let f = await studio().files.upload({ file: new Blob([new Uint8Array(video.bytes!)], { type: mime }), config: { mimeType: mime } });
    uploaded = f.name;
    for (let i = 0; i < 60 && f.state === "PROCESSING"; i++) {
      await new Promise((r) => setTimeout(r, 2000));
      f = await studio().files.get({ name: f.name! });
    }
    if (f.state !== "ACTIVE") throw new Error("Video processing failed");
    media = { fileData: { fileUri: f.uri!, mimeType: f.mimeType ?? mime } };
  }
  try {
    return await run(media);
  } finally {
    if (uploaded) studio().files.delete({ name: uploaded }).catch(() => {});
  }
}

function generateTeardown(media: Part, context: string) {
  return generate<Teardown>(
    MODEL,
    [media, { text: `Context about this video/ad:\n${context}` }],
    teardownSchema,
    `You are a senior performance-marketing creative strategist. Tear down this short-form video ad/organic video so another brand can learn the winning structure. Be specific to what is actually seen and heard; timestamps as m:ss. Transcript must be the real spoken words (empty array if no speech). ${HOOK_RULES} Write in English.`,
  );
}

/** Adds score + rewrites to teardowns created before the hook schema had them, from the saved text only. */
export async function scoreHook(t: Teardown) {
  const { data } = await generate<{ score: number; rewrites: string[] }>(
    MODEL,
    [{ text: JSON.stringify({ summary: t.summary, hook: t.hook, angle: t.angle, transcript: t.transcript.slice(0, 4) }) }],
    { type: Type.OBJECT, properties: { score: hookProps.score, rewrites: hookProps.rewrites }, required: ["score", "rewrites"] },
    `You are a senior performance-marketing creative strategist reviewing the first 3 seconds of a short-form video from its teardown. ${HOOK_RULES} English.`,
  );
  return { score: Math.max(0, Math.min(100, Math.round(data.score))), rewrites: data.rewrites.slice(0, 3) };
}

export type Brief = {
  concept: string;
  hooks: { visual: string; spoken: string; text_overlay: string }[];
  script: { t: string; shot: string; action: string; dialogue: string; on_screen_text: string }[];
  cta: string;
  ad_copy: { primary_text: string; headline: string; cta_button: string }[];
  creator_notes: string[];
};

export async function writeBrief(t: Teardown, product: { name: string; benefits: string; price?: string; audience?: string }) {
  return generate<Brief>(
    MODEL,
    [{ text: `WINNING REFERENCE TEARDOWN:\n${JSON.stringify(t)}\n\nMY PRODUCT:\n${JSON.stringify(product)}` }],
    {
      type: Type.OBJECT,
      properties: {
        concept: str,
        hooks: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { visual: str, spoken: str, text_overlay: str }, required: ["visual", "spoken", "text_overlay"] } },
        script: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { t: str, shot: str, action: str, dialogue: str, on_screen_text: str }, required: ["t", "shot", "action", "dialogue", "on_screen_text"] } },
        cta: str,
        ad_copy: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { primary_text: str, headline: str, cta_button: str }, required: ["primary_text", "headline", "cta_button"] } },
        creator_notes: strArr,
      },
      required: ["concept", "hooks", "script", "cta", "ad_copy", "creator_notes"],
    },
    "Write a ready-to-shoot creative brief for MY PRODUCT that reuses the STRUCTURE (angle, hook mechanics, pacing, proof) of the winning reference, never its exact words or claims. Give 8 hook variations, a 20-40s shot-by-shot script for a UGC creator with the real product, and 3 ad copy variants for Meta/TikTok. Product facts (features, materials, numbers, durations, prices, results) may only come from MY PRODUCT; never invent or exaggerate them and never reuse the reference product's claims. If a detail is missing, write around it or use a [placeholder]. No unverifiable medical or income claims. English.",
  );
}

export type HookPack = { hooks: { hook: string; type: string }[]; angles: { name: string; why: string }[]; ad_copy: { primary_text: string; headline: string }[] };

export async function generateHooks(product: string, provider = "gemini") {
  const str = { type: Type.STRING };
  return generate<HookPack>(
    FAST,
    [{ text: `Product: "${product}"` }],
    {
      type: Type.OBJECT,
      properties: {
        hooks: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { hook: str, type: { type: Type.STRING, description: "e.g. Problem, Curiosity, Social proof, Before/After, Callout, Contrarian" } }, required: ["hook", "type"] } },
        angles: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { name: str, why: str }, required: ["name", "why"] } },
        ad_copy: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { primary_text: str, headline: str }, required: ["primary_text", "headline"] } },
      },
      required: ["hooks", "angles", "ad_copy"],
    },
    "You are a senior direct-response creative strategist for TikTok and Meta ads. For the product, write exactly 10 scroll-stopping opening hooks for short-form video (spoken line, max 14 words each, varied types), 3 marketing angles with one-sentence reasoning, and 2 Meta ad copies (primary text max 60 words, headline max 8 words). Specific, concrete, no hashtags, no emojis, English.",
    provider,
  );
}

export type HookAnalysis = {
  visual_hook: string; verbal_hook: string; on_screen_text: string; hook_type: string;
  score: number; why_it_works: string[]; improve: string[]; rewrite_hooks: string[];
};

export async function analyzeHook(video: VideoInput, context: string, provider = "gemini") {
  const str = { type: Type.STRING };
  const list = { type: Type.ARRAY, items: str };
  return withVideo(video, (media) =>
    generate<HookAnalysis>(
      FAST,
      [media, { text: `Context:\n${context}` }],
      {
        type: Type.OBJECT,
        properties: {
          visual_hook: str, verbal_hook: str, on_screen_text: str, hook_type: str,
          score: { type: Type.INTEGER, description: "0-100 hook strength" },
          why_it_works: list, improve: list, rewrite_hooks: list,
        },
        required: ["visual_hook", "verbal_hook", "on_screen_text", "hook_type", "score", "why_it_works", "improve", "rewrite_hooks"],
      },
      "You analyze ONLY the first 3 seconds of this short-form video as a performance-marketing creative strategist. Describe exactly what is seen (visual_hook), said (verbal_hook, empty if none) and written on screen. Score hook strength 0-100. Give 3 reasons it works, 2 improvements and 3 rewritten hook lines. English.",
      provider,
    ),
  );
}

export type LandingAnalysis = {
  summary: string;
  product: string;
  price: string;
  offer: string;
  page_type: string;
  structure: { section: string; purpose: string }[];
  trust_elements: string[];
  urgency_tactics: string[];
  missing: string[];
  ad_to_page_tips: string[];
  score: number;
};

export async function analyzeLanding(page: { url: string; text: string }) {
  return generate<LandingAnalysis>(
    MODEL,
    [{ text: `LANDING PAGE URL: ${page.url}\n\nPAGE CONTENT (markdown, may be truncated):\n${page.text.slice(0, 24_000)}` }],
    {
      type: Type.OBJECT,
      properties: {
        summary: str, product: str,
        price: { type: Type.STRING, description: "Main price and bundle prices exactly as shown, or 'Not shown'" },
        offer: { type: Type.STRING, description: "Discounts, bundles, guarantees, free shipping exactly as shown" },
        page_type: { type: Type.STRING, description: "Product page / Advertorial / Quiz / Listicle / Home page / Lead form / Other" },
        structure: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { section: str, purpose: str }, required: ["section", "purpose"] } },
        trust_elements: strArr, urgency_tactics: strArr, missing: strArr, ad_to_page_tips: strArr,
        score: { type: Type.INTEGER, description: "Conversion readiness 0-100" },
      },
      required: ["summary", "product", "price", "offer", "page_type", "structure", "trust_elements", "urgency_tactics", "missing", "ad_to_page_tips", "score"],
    },
    "You are a direct-response CRO strategist reviewing the landing page an ad sends traffic to. Only report prices, offers, review counts and claims that appear in the content; never invent numbers. List the page sections top to bottom (max 10), trust elements, urgency tactics, what is missing that top-converting pages usually have (max 6), and 3-5 tips for matching ad creative to this page. Be honest with the score. English, concise.",
  );
}

export type Pattern = {
  summary: string;
  common_hooks: { pattern: string; examples: string[] }[];
  angles: { name: string; share: string; why: string }[];
  pacing: string;
  formula: string;
  differences: string[];
  briefs: { title: string; hook: string; outline: string[] }[];
};

export async function synthesizePatterns(teardowns: { label: string; t: Teardown }[]) {
  return generate<Pattern>(
    MODEL,
    [{ text: teardowns.map((x, i) => `#${i + 1} ${x.label}\n${JSON.stringify({ hook: x.t.hook, angle: x.t.angle, pacing: x.t.pacing, offer: x.t.offer, formula: x.t.replicable_formula, pain_points: x.t.pain_points })}`).join("\n\n") }],
    {
      type: Type.OBJECT,
      properties: {
        summary: str,
        common_hooks: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { pattern: str, examples: strArr }, required: ["pattern", "examples"] } },
        angles: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { name: str, share: { type: Type.STRING, description: "e.g. 3 of 5 videos" }, why: str }, required: ["name", "share", "why"] } },
        pacing: str, formula: str, differences: strArr,
        briefs: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { title: str, hook: str, outline: strArr }, required: ["title", "hook", "outline"] } },
      },
      required: ["summary", "common_hooks", "angles", "pacing", "formula", "differences", "briefs"],
    },
    "You compare several winning short-form video teardowns and extract what they share: recurring hook patterns (cite video numbers as examples), angles with how many videos use each, typical pacing, one reusable creative formula, and notable differences. Then write exactly 3 new brief ideas that combine the strongest shared elements, each with a hook and a 4-6 step outline. English, concise.",
  );
}

export type TrendLabel = { id: string; relevance: number; kind: "selling" | "channel"; product: string };

/** Splits trend videos into "selling" (pushes a buyable product) vs "channel" (audience-building) and extracts the product. */
export async function classifyTrends(category: string, items: { id: string; text: string }[]) {
  if (!items.length) return [] as TrendLabel[];
  const { data } = await generate<{ labels: TrendLabel[] }>(
    FAST,
    [{ text: `Category: "${category}".\n\n${items.map((i) => `[${i.id}] ${i.text.slice(0, 260).replace(/\s+/g, " ")}`).join("\n")}` }],
    {
      type: Type.OBJECT,
      properties: {
        labels: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: { id: { type: Type.STRING }, relevance: { type: Type.INTEGER }, kind: { type: Type.STRING, enum: ["selling", "channel"] }, product: { type: Type.STRING } },
            required: ["id", "relevance", "kind", "product"],
          },
        },
      },
      required: ["labels"],
    },
    "For each short video caption: relevance 0-100 to the category for an ecommerce researcher (score < 30 if not English or off-topic). kind = \"selling\" if it promotes a specific product people can buy (shop link, product demo, haul, 'link in bio', discount, TikTok Shop), else \"channel\" (entertainment, tips, vlog, audience building). product = 2-4 word generic English product name for selling videos (e.g. \"led dog collar\"), empty string for channel. Return every id.",
  );
  return data.labels;
}

export type AudienceInsight = {
  summary: string;
  audience: string;
  sentiment: { positive: number; neutral: number; negative: number };
  themes: { name: string; share: number; detail: string; quote: string }[];
  questions: string[];
  objections: string[];
  desires: string[];
  phrases: string[];
  hook_ideas: string[];
};

const audienceSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    summary: str,
    audience: str,
    sentiment: { type: Type.OBJECT, properties: { positive: { type: Type.INTEGER }, neutral: { type: Type.INTEGER }, negative: { type: Type.INTEGER } }, required: ["positive", "neutral", "negative"] },
    themes: {
      type: Type.ARRAY,
      items: { type: Type.OBJECT, properties: { name: str, share: { type: Type.INTEGER }, detail: str, quote: str }, required: ["name", "share", "detail", "quote"] },
    },
    questions: strArr,
    objections: strArr,
    desires: strArr,
    phrases: strArr,
    hook_ideas: strArr,
  },
  required: ["summary", "audience", "sentiment", "themes", "questions", "objections", "desires", "phrases", "hook_ideas"],
};

/** Reads public comments the way a creative strategist would: what the audience cares about, asks, doubts and says in their own words. */
export async function analyzeAudience(context: string, comments: { text: string; likes: number }[]) {
  const lines = comments.map((c) => `- (${c.likes} likes) ${c.text}`).join("\n");
  return generate<AudienceInsight>(
    FAST,
    [{ text: `${context}\n\n${comments.length} public comments, most liked first:\n${lines}` }],
    audienceSchema,
    [
      "You are a creative strategist doing voice-of-customer research from short-form video comments. Write in English.",
      "Ignore spam, tags of friends, emoji-only and off-topic comments. Weigh comments by likes.",
      "themes: 3-6 topics the audience talks about, share = rough % of meaningful comments (they need not sum to 100), quote = one short verbatim comment, never a username.",
      "questions: real questions viewers ask. objections: doubts and reasons not to buy. desires: outcomes they want.",
      "phrases: 5-10 short verbatim phrases worth reusing in ad copy. hook_ideas: 3-5 video hooks that answer what the audience said.",
      "sentiment: % positive, neutral, negative, summing to 100. Leave a list empty rather than invent items. Do not mention or guess commenter identities.",
    ].join(" "),
  );
}
