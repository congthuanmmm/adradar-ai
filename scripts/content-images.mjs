// Fetches/generates content images into public/content/<out>.webp and prints the `Img` JSON for each.
// Usage: node scripts/content-images.mjs jobs.json
// Job: { "out": "glossary/hook-cover", "alt": "...", "kind": "kie", "prompt": "...", "ratio": "16:9" }
//    | { "out": "...", "alt": "...", "kind": "pexels" | "pixabay", "id": 123 }
//    | { "out": "...", "alt": "...", "kind": "file", "path": "/abs/screenshot.png" }
import sharp from "sharp";
import { readFile, writeFile } from "node:fs/promises";

const KIE = (process.env.KIE_API_KEY ?? "").match(/[0-9a-f]{32}/)?.[0];
const STYLE = "Clean editorial illustration, near-black (#07070C) background, soft cyan (#38E8D0) and violet (#7C6BFF) accents, premium SaaS look. No text, no letters, no logos, no brand names, no watermarks.";
const MAX_W = 1600;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const buf = async (url, headers) => Buffer.from(await (await fetch(url, { headers })).arrayBuffer());

async function kie(job) {
  const h = { Authorization: `Bearer ${KIE}`, "Content-Type": "application/json" };
  const j = await (await fetch("https://api.kie.ai/api/v1/jobs/createTask", { method: "POST", headers: h, body: JSON.stringify({ model: "nano-banana-2", input: { prompt: `${job.prompt} ${STYLE}`, aspect_ratio: job.ratio ?? "16:9", output_format: "png" } }) })).json();
  const id = j.data?.taskId;
  if (!id) throw new Error(JSON.stringify(j));
  for (let i = 0; i < 90; i++) {
    await sleep(4000);
    const d = (await (await fetch(`https://api.kie.ai/api/v1/jobs/recordInfo?taskId=${id}`, { headers: h })).json()).data;
    if (d?.state === "fail") throw new Error(d.failMsg);
    if (d?.state === "success") return { data: await buf(JSON.parse(d.resultJson).resultUrls[0]) };
  }
  throw new Error("timeout");
}

async function pexels(job) {
  const p = await (await fetch(`https://api.pexels.com/v1/photos/${job.id}`, { headers: { Authorization: process.env.PEXELS_API_KEY } })).json();
  return { data: await buf(p.src.large2x), credit: `Photo: ${p.photographer} / Pexels`, creditUrl: p.url };
}

async function pixabay(job) {
  const p = (await (await fetch(`https://pixabay.com/api/?key=${process.env.PIXABAY_API_KEY}&id=${job.id}`)).json()).hits[0];
  return { data: await buf(p.largeImageURL), credit: `Image: ${p.user} / Pixabay`, creditUrl: p.pageURL };
}

const SOURCES = { kie, pexels, pixabay, file: async (job) => ({ data: await readFile(job.path) }) };

async function run(job) {
  const { data, ...credit } = await SOURCES[job.kind](job);
  const out = await sharp(data).resize({ width: MAX_W, withoutEnlargement: true }).webp({ quality: 80 }).toBuffer({ resolveWithObject: true });
  await writeFile(`public/content/${job.out}.webp`, out.data);
  return { out: job.out, img: { src: `/content/${job.out}.webp`, alt: job.alt, width: out.info.width, height: out.info.height, ...(job.caption ? { caption: job.caption } : {}), ...credit } };
}

const jobs = JSON.parse(await readFile(process.argv[2], "utf8"));
const res = await Promise.allSettled(jobs.map(run));
const ok = res.flatMap((r, i) => (r.status === "fulfilled" ? [r.value] : (console.error(jobs[i].out, r.reason.message), [])));
console.log(JSON.stringify(ok, null, 2));
