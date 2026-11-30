import { GROUPS, entries, type Group, type Img } from "@/lib/content";
import { GUIDES } from "@/lib/marketing";

export const TOPICS = [
  ["products", "Find products"],
  ["competitors", "Spy on competitors"],
  ["creative", "Write creatives"],
  ["testing", "Test and scale"],
  ["metrics", "Metrics and terms"],
] as const;
export type Topic = (typeof TOPICS)[number][0];

export type Resource = { href: string; title: string; desc: string; type: string; topic: Topic; minutes: number; cover?: Img };

const TOPIC_OF: Record<string, Topic> = Object.fromEntries(
  (
    [
      ["products", "guides/tiktok-product-research-workflow guides/find-winning-products-with-meta-ad-library guides/7-day-viral-video-research answers/how-to-find-trending-tiktok-products answers/how-to-tell-if-a-product-is-saturated answers/how-to-find-viral-youtube-shorts-in-your-niche answers/how-to-use-tiktok-creative-center glossary/winning-product glossary/dropshipping"],
      ["competitors", "guides/weekly-competitor-ad-review guides/spy-on-competitor-ads guides/agency-creative-research-process answers/how-to-see-competitors-facebook-ads answers/how-to-tell-how-long-a-facebook-ad-has-been-running answers/how-to-find-winning-facebook-ads glossary/ad-spy-tool glossary/meta-ad-library"],
      ["creative", "guides/ugc-ad-brief-for-creators guides/reverse-engineer-a-viral-video-ad guides/write-scroll-stopping-hooks guides/ad-creative-brief-template answers/how-to-write-a-video-ad-hook answers/how-to-write-a-creative-brief answers/what-makes-a-ugc-ad-convert answers/how-to-build-a-swipe-file glossary/hook glossary/ugc glossary/swipe-file glossary/creative-brief glossary/spark-ads"],
      ["testing", "guides/facebook-ad-creative-testing-framework guides/scale-winning-ads-with-new-hooks answers/what-is-a-good-hook-rate answers/how-many-creatives-to-test-per-ad-set glossary/creative-fatigue"],
    ] as [Topic, string][]
  ).flatMap(([t, list]) => list.split(" ").map((k) => [k, t])),
);

const DEFAULT_TOPIC: Record<Group, Topic> = { glossary: "metrics", compare: "competitors", guides: "creative", answers: "creative" };

export const FEATURED = "guides/tiktok-product-research-workflow";

const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

export const legacyGuides = () => GUIDES.filter((g) => !entries("guides").some((e) => e.slug === g.slug));

export function resources(groups: Group[] = ["guides", "answers", "compare", "glossary"]): Resource[] {
  const json = groups.flatMap((g) =>
    entries(g).map((e) => {
      const text = [e.answer, ...e.sections.flatMap((s) => [...(s.paragraphs ?? []), ...(s.bullets ?? [])]), ...(e.faq ?? []).map((f) => f.a)].join(" ");
      return { href: `/${g}/${e.slug}`, title: e.title, desc: e.description, type: GROUPS[g].kicker, topic: TOPIC_OF[`${g}/${e.slug}`] ?? DEFAULT_TOPIC[g], minutes: Math.max(2, Math.round(words(text) / 230)), cover: e.cover };
    }),
  );
  const legacy = groups.includes("guides")
    ? legacyGuides().map((g) => ({ href: `/guides/${g.slug}`, title: g.title, desc: g.desc, type: "Guide", topic: TOPIC_OF[`guides/${g.slug}`] ?? "creative", minutes: g.minutes }))
    : [];
  return [...json, ...legacy];
}
