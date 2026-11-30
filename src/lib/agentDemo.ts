/** Recorded from a real ViralOwl MCP session (tools/call against /api/mcp) on 2026-11-29. */
export const AGENT_DEMO = {
  recordedAt: "Nov 29, 2026",
  prompt: "What's going viral for glow pajamas this week? Tear down WonderColor's top Reel.",
  search: {
    tool: "search_ads_and_videos",
    args: '{ "query": "glow pajama", "country": "US" }',
    sources: 5,
    results: 48,
    top: [
      { creator: "frozenglow.us", views: 2929102, comments: 1048, posted: "Nov 21" },
      { creator: "rosyblink_", views: 1227431, comments: 1172, posted: "Nov 17" },
      { creator: "thecozybts", views: 1177982, comments: 446, posted: "Nov 23" },
      { creator: "wondercolorcozy", views: 573125, comments: 1418, posted: "Nov 20", pick: true },
    ],
  },
  teardown: {
    tool: "teardown_item",
    args: '{ "item_id": "04fb70c1…" }',
    overlay: "Disney lovers NEED to see this... 🤩🎄❤️",
    visual: "Top-down POV slicing open Mickey wrapping paper over a plush red background.",
    why: "Tactile ASMR paper-slicing plus a direct callout to a passionate fandom grabs attention in the first second.",
    angle: "Unboxing / ASMR product showcase",
    offer: "Comment “MICKEY” to get the link",
    pacing: "2.5 s shots · no voice · festive pop",
    formula: "Niche audience callout hook + ASMR gift unboxing reveal + mirror try-on of the details",
    objections: ["Will the fabric look cheap?", "Is it flattering when worn?"],
  },
  answer: [
    "Reels dominate this niche right now: the top 4 glow-pajama Reels have 5.9M views combined, all posted in the last 2 weeks.",
    "WonderColor's Reel has the most comments (1,418) because the CTA asks viewers to comment “MICKEY” for the link.",
    "To make your version, keep the 3-beat formula and answer both objections on camera: a fabric close-up at 0:05, a mirror try-on at 0:09.",
  ],
} as const;
