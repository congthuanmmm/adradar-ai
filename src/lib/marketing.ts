export type Page = { slug: string; name: string; title: string; lead: string; points: [string, string][]; cta: [string, string] };

export const FEATURES: Page[] = [
  {
    slug: "ad-search", name: "Ad Search", title: "Find the Meta and TikTok ads that are already working",
    lead: "Search any product or niche and see running Facebook, Instagram and TikTok ads, ranked by how long they have run and how many variants the advertiser is testing.",
    points: [
      ["Days running and variant count", "Ads that keep running for weeks with many variants are usually profitable. We surface both on every card."],
      ["Scaling, Testing and Evergreen labels", "A transparent heuristic built on run time, variants and how many Pages run the same creative. No made-up spend numbers."],
      ["Landing page in one click", "Every ad links to its landing page, and AI Landing Page Analysis breaks down the offer, price and trust elements."],
      ["TikTok Creative Center top ads", "Switch to the TikTok Ads tab to see top-performing TikTok ads by country and industry."],
    ],
    cta: ["/app", "Search ads free"],
  },
  {
    slug: "viral-finder", name: "Viral Finder", title: "Breakout TikTok, Shorts and Instagram Reels from the last 7 days",
    lead: "Old viral videos tell you what worked last year. Viral Finder only shows short videos published in the last 7 days, sorted by views per day.",
    points: [
      ["TikTok, YouTube Shorts, Instagram and Facebook Reels", "Four sources in one search, streamed in as each one finishes. Facebook Reels are on paid plans and cover the last 90 days, because Facebook search returns few videos under a week old."],
      ["Views per day, not just views", "A 2-day-old video with 400K views beats a 2-year-old video with 4M. We rank by momentum."],
      ["AI relevance filter", "Gemini removes results that only match a keyword by accident, so you see the product, not noise."],
      ["Save to a board in one click", "Keep the winners and tear them down later."],
    ],
    cta: ["/app?tab=viral", "Find viral videos"],
  },
  {
    slug: "ai-teardown", name: "AI Teardown", title: "Know exactly why a video converts",
    lead: "AI watches the full video and returns the hook, transcript, storyboard, pain points, objections, offer, angle and a formula you can reuse.",
    points: [
      ["First-3-second hook breakdown", "Visual, verbal and on-screen text hooks, with a score and three rewritten hooks."],
      ["Scene-by-scene storyboard", "Timestamps, shot types and what each scene does for the sale."],
      ["Landing Page Analysis", "Screenshot and AI review of the page behind the ad: offer, price anchoring, trust and gaps."],
      ["Video kept safe", "We back up the media so your teardown still works after the ad stops running."],
    ],
    cta: ["/app", "Run a teardown"],
  },
  {
    slug: "creative-brief", name: "Creative Brief", title: "Turn research into briefs your creators can shoot",
    lead: "Generate a shoot-ready brief from any teardown, or select 3–10 winning videos and let AI find the pattern they share.",
    points: [
      ["Shoot-ready scripts", "Hook variants, scene list, b-roll, on-screen text and a call to action."],
      ["Multi-Video Pattern", "Common hooks, angles and pacing across your best videos, plus three new brief ideas."],
      ["Built for UGC and editors", "Plain-language instructions anyone on your team can follow."],
      ["Share with one link", "Send a read-only board to a client or freelancer, no login needed."],
    ],
    cta: ["/app/boards", "Create a brief"],
  },
  {
    slug: "swipe-boards", name: "Swipe Boards", title: "Every winning ad, in one organised place",
    lead: "Save ads and videos to boards, tag them, share them with your team or a client, and export to CSV or your AI assistant.",
    points: [
      ["Boards and tags", "Group research by client, product or angle."],
      ["Team workspaces", "Invite teammates with a link and work from the same boards and teardowns."],
      ["Public share links", "Client-ready, read-only pages that never expose the original third-party video."],
      ["CSV, REST API and MCP", "Pull your research into spreadsheets, scripts, Claude, ChatGPT or Cursor."],
    ],
    cta: ["/app/boards", "Open boards"],
  },
  {
    slug: "watchlist", name: "Watchlist", title: "Know the moment a competitor starts scaling",
    lead: "Track brands by domain or Facebook Page. We check them every week and alert you when they launch a burst of new ads or keep an ad running past 30 days.",
    points: [
      ["Weekly automatic checks", "No need to remember to look. Results land in your dashboard."],
      ["New-variant bursts", "A sudden wave of new creatives usually means a new offer or a winning angle."],
      ["30-day survivors", "Ads that pass 30 days are rarely losing money. They are worth a teardown."],
      ["Check now", "Run a manual check any time with one search credit."],
    ],
    cta: ["/app/watchlist", "Track a competitor"],
  },
];

export const SOLUTIONS: Page[] = [
  {
    slug: "dropshippers", name: "Dropshippers", title: "Validate a product before you spend a dollar on stock",
    lead: "See how many stores are already running ads for a product, how long those ads survive, and which videos are pulling free traffic this week.",
    points: [
      ["Product demand signals", "Active ads, Pages running and new ads in the last 7 days for any product keyword."],
      ["Free-traffic proof", "7-day viral TikTok, Shorts and Reels show whether organic demand is real."],
      ["Steal the angle, not the video", "Teardowns tell you why a video works so you can shoot your own."],
      ["Landing page benchmarks", "Compare price, offer and trust elements against stores that are already scaling."],
    ],
    cta: ["/app", "Validate a product"],
  },
  {
    slug: "media-buyers", name: "Media buyers", title: "Never run out of angles to test",
    lead: "Fill your testing pipeline with hooks and angles that are already proven in the market, and track competitors so you see their next move first.",
    points: [
      ["Scaling labels", "Spot creatives competitors are pushing budget behind."],
      ["Hook library", "Save hooks by type and score, then rewrite them for your offer."],
      ["Competitor watchlist", "Weekly alerts on new-variant bursts and 30-day survivors."],
      ["API and MCP", "Pipe research straight into your reporting or AI workflows."],
    ],
    cta: ["/app", "Find angles"],
  },
  {
    slug: "agencies", name: "Agencies", title: "Client-ready research in hours, not days",
    lead: "Shared team workspaces, swipe boards per client and public share links make ViralOwl your agency's research department.",
    points: [
      ["Team workspaces", "Invite your strategists and editors with a link."],
      ["One board per client", "Keep research separated and easy to hand off."],
      ["Share links clients love", "Read-only pages with teardowns and briefs, no login required."],
      ["Export anywhere", "CSV for decks, REST API and MCP for automation."],
    ],
    cta: ["/app/team", "Set up your team"],
  },
  {
    slug: "creative-teams", name: "Creative teams", title: "Briefs your editors and UGC creators can actually shoot",
    lead: "Go from a viral reference to a scene-by-scene brief with hook variants, b-roll and on-screen text in under a minute.",
    points: [
      ["Storyboards with timestamps", "Every scene, shot type and purpose, from real winning videos."],
      ["Multi-Video Pattern", "Find the formula shared by your 3–10 best references."],
      ["Hook variants", "Eight hook variations per brief, each with the visual, spoken line and on-screen text."],
      ["Works in the browser", "Nothing to install for your freelancers."],
    ],
    cta: ["/app", "Write a brief"],
  },
];

export type Guide = { slug: string; title: string; desc: string; minutes: number; body: [string, string[]][] };

export const GUIDES: Guide[] = [
  {
    slug: "find-winning-products-with-meta-ad-library", minutes: 6,
    title: "How to find winning products with the Meta Ad Library",
    desc: "Read days running, variant count and Pages running to tell testing ads from scaling ads.",
    body: [
      ["Why the Ad Library matters", ["Every active Facebook and Instagram ad is public in the Meta Ad Library. It does not show spend for commercial ads, but it does show when an ad started and how many versions exist.", "Advertisers turn off losing ads quickly. An ad that keeps running is a strong signal that it pays for itself."]],
      ["The three signals to read", ["Days running: under 7 days is a test; 14–60 days with several variants usually means the ad is scaling; 60+ days is evergreen.", "Variant count: brands duplicate winners into many versions (sizes, captions, hooks). Five or more variants is a strong scaling signal.", "Pages running: when three or more different Pages run the same creative, the product is being pushed by several stores."]],
      ["A 10-minute workflow", ["Search your product keyword in ViralOwl Ad Search and sort by days running.", "Open the landing page of the top three ads and compare price, offer and guarantee.", "Save the best ads to a board and run an AI Teardown on the strongest video."]],
      ["Common mistakes", ["Copying a video one-to-one. Platforms penalise duplicate content and your audience has already seen it.", "Judging by likes. Ads can be boosted; run time and variants are harder to fake."]],
    ],
  },
  {
    slug: "7-day-viral-video-research", minutes: 5,
    title: "Why only the last 7 days of viral videos matter",
    desc: "Momentum beats total views. How to use views per day to catch trends early.",
    body: [
      ["Old viral videos mislead", ["A video with 10M views from 2023 tells you what worked in 2023. Audiences, sounds and formats change every few weeks."]],
      ["Use views per day", ["Divide views by days since posting. A 3-day-old video at 300K views (100K/day) is a stronger signal than a 300-day-old video at 3M (10K/day).", "ViralOwl Viral Finder returns TikTok, YouTube Shorts and Instagram Reels from the last 7 days, plus Facebook Reels from the last 90 days on paid plans."]],
      ["What to do with a breakout video", ["Save it, run an AI Teardown, and look at the hook and the first scene. Those are the parts to adapt.", "Check whether the same product already has paid ads running. Organic + paid together is the strongest demand signal."]],
    ],
  },
  {
    slug: "write-scroll-stopping-hooks", minutes: 7,
    title: "How to write scroll-stopping hooks for TikTok and Reels",
    desc: "The 3-second rule, 8 hook types that convert, and how to test them.",
    body: [
      ["The first 3 seconds decide everything", ["Most viewers decide to keep watching within 1–3 seconds. A good hook combines a visual pattern interrupt, a spoken line and on-screen text that all say the same thing."]],
      ["8 hook types that work", ["Problem call-out (\"If your back hurts after work…\")", "Bold claim, curiosity gap, before/after, social proof, \"stop doing this\", demonstration, and \"POV\" storytelling."]],
      ["Test hooks, not whole videos", ["Keep the body of the video the same and swap only the first 3 seconds. You can test 5 hooks for the cost of one shoot.", "Use the free ViralOwl Hook Generator for ideas and the Hook Analyzer to score a hook you already have."]],
    ],
  },
  {
    slug: "ad-creative-brief-template", minutes: 6,
    title: "The ad creative brief template that editors actually follow",
    desc: "What to include in a brief for UGC creators and editors, with an example.",
    body: [
      ["A brief is a shot list, not an essay", ["Editors and creators need to know what to film, in what order, and what text appears on screen. Strategy belongs in one sentence at the top."]],
      ["The 7 sections", ["Goal and audience in one line.", "Hook options (3–5).", "Scene list with timestamps, shot type and line.", "B-roll list.", "On-screen text.", "Call to action and offer.", "References: the winning videos this brief is based on."]],
      ["Generate it from research", ["In ViralOwl, open any teardown and click Generate brief, or select 3–10 teardowns in a board and run Multi-Video Pattern to get three briefs built on the shared formula."]],
    ],
  },
  {
    slug: "spy-on-competitor-ads", minutes: 5,
    title: "How to monitor competitor ads without checking every day",
    desc: "Set up a watchlist that alerts you when a competitor launches or scales.",
    body: [
      ["What to watch for", ["New-variant bursts: five or more new ads in a week usually means a new offer, product or angle.", "30-day survivors: ads that pass a month are almost always profitable."]],
      ["Set it up once", ["Add up to three competitors by domain or Facebook Page in the ViralOwl Watchlist. We check them weekly and show alerts in your dashboard.", "Use Check now before a planning meeting to get the latest picture."]],
      ["Turn alerts into tests", ["Tear down the new or long-running ad, generate a brief, and put your own version into testing the same week."]],
    ],
  },
];
