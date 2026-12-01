import { FREE_TOOLS } from "@/lib/freeTools";

export type NavLink = { href: string; label: string; desc: string };

export const PRODUCT_LINKS: NavLink[] = [
  { href: "/features/ad-search", label: "Ad Search", desc: "Running Meta & TikTok ads with days running and variants" },
  { href: "/features/viral-finder", label: "Viral Finder", desc: "Breakout TikTok, Shorts and Reels from the last 7 days" },
  { href: "/features/ai-teardown", label: "AI Teardown", desc: "Hook, script, storyboard and angle of any video" },
  { href: "/features/creative-brief", label: "Creative Brief", desc: "Shoot-ready briefs and multi-video patterns" },
  { href: "/features/swipe-boards", label: "Swipe Boards", desc: "Save, tag, share and export your research" },
  { href: "/features/watchlist", label: "Watchlist", desc: "Weekly alerts when competitors launch or scale" },
];

export const SOLUTION_LINKS: NavLink[] = [
  { href: "/solutions/dropshippers", label: "Dropshippers", desc: "Validate products before you buy stock" },
  { href: "/solutions/media-buyers", label: "Media buyers", desc: "Feed your ad account with proven angles" },
  { href: "/solutions/agencies", label: "Agencies", desc: "Shared boards and client-ready share links" },
  { href: "/solutions/creative-teams", label: "Creative teams", desc: "Briefs your editors and UGC creators can shoot" },
];

export const FREE_TOOL_LINKS: NavLink[] = [
  ...FREE_TOOLS.map((t) => ({ href: `/free-tools/${t.slug}`, label: t.name, desc: t.short })),
];

export const RESOURCE_LINKS: NavLink[] = [
  { href: "/guides", label: "Guides", desc: "Step-by-step playbooks with templates and examples" },
  { href: "/answers", label: "Answers", desc: "Direct answers to common ad research questions" },
  { href: "/glossary", label: "Glossary", desc: "Ad and short-video terms in plain English" },
  { href: "/compare", label: "Compare", desc: "ViralOwl vs Minea, Pipiads, Foreplay and more" },
];

export const TOP_LINKS = [
  { href: "/trends", label: "Trends" },
  { href: "/pricing", label: "Pricing" },
  { href: "/support", label: "Support" },
];
