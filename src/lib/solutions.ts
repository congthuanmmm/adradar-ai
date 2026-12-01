import fs from "node:fs";
import path from "node:path";
import type { Img } from "@/lib/content";
import { SOLUTIONS } from "@/lib/marketing";

export type Solution = {
  slug: string;
  name: string;
  title: string;
  lead: string;
  metaTitle?: string;
  metaDescription?: string;
  cta: [string, string];
  hero?: Img;
  pains?: { heading: string; items: [string, string][] };
  steps?: { title: string; text: string; image?: Img }[];
  example?: { heading: string; paragraphs: string[]; image?: Img };
  features?: string[];
  reads?: string[];
  faq?: { q: string; a: string }[];
  answer?: string;
  sources?: { label: string; url: string }[];
  points?: [string, string][];
};

const DIR = path.join(process.cwd(), "content", "solutions");

export function solution(slug: string): Solution | undefined {
  const base = SOLUTIONS.find((s) => s.slug === slug);
  if (!base) return undefined;
  const file = path.join(DIR, `${slug}.json`);
  return fs.existsSync(file) ? { ...base, ...JSON.parse(fs.readFileSync(file, "utf8")) } : base;
}
