import fs from "node:fs";
import path from "node:path";
import { GUIDES } from "@/lib/marketing";

export const GROUPS = {
  glossary: { label: "Glossary", kicker: "Glossary", intro: "Plain definitions of the ad and short-video terms media buyers, dropshippers and creative teams use every day." },
  compare: { label: "Compare", kicker: "Comparison", intro: "How ViralOwl compares with other ad spy and creative research tools, based on each tool's public pages." },
  guides: { label: "Guides", kicker: "Guide", intro: "Practical playbooks from finding a product to briefing your creators." },
  answers: { label: "Answers", kicker: "Answer", intro: "Short, direct answers to common questions about finding winning ads and viral product videos." },
} as const;
export type Group = keyof typeof GROUPS;

export type Img = { src: string; alt: string; width: number; height: number; caption?: string; credit?: string; creditUrl?: string };

export type Entry = {
  group: Group;
  slug: string;
  status: "published" | "draft";
  title: string;
  description: string;
  answer: string;
  updated: string;
  cover?: Img;
  sections: { heading: string; paragraphs?: string[]; bullets?: string[]; image?: Img }[];
  table?: { columns: string[]; rows: string[][] };
  faq?: { q: string; a: string }[];
  sources?: { label: string; url: string }[];
  related?: string[];
};

const ROOT = path.join(process.cwd(), "content");
const cache = new Map<Group, Entry[]>();

export function entries(group: Group): Entry[] {
  const hit = cache.get(group);
  if (hit) return hit;
  const dir = path.join(ROOT, group);
  const list = fs.existsSync(dir)
    ? fs.readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => ({ ...JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")), group, slug: f.slice(0, -5) }) as Entry)
    : [];
  const published = list.filter((e) => e.status === "published" && e.title && e.answer && e.sections?.length).sort((a, b) => a.title.localeCompare(b.title));
  cache.set(group, published);
  return published;
}

export const entry = (group: Group, slug: string) => entries(group).find((e) => e.slug === slug);

export const allEntries = () => (Object.keys(GROUPS) as Group[]).flatMap(entries);

export function relatedEntries(e: Entry): { href: string; title: string }[] {
  return (e.related ?? []).flatMap((r) => {
    const [g, s] = r.split("/");
    const hit = g in GROUPS ? entry(g as Group, s) : undefined;
    if (hit) return [{ href: `/${g}/${s}`, title: hit.title }];
    const guide = g === "guides" ? GUIDES.find((x) => x.slug === s) : undefined;
    return guide ? [{ href: `/guides/${s}`, title: guide.title }] : [];
  });
}
