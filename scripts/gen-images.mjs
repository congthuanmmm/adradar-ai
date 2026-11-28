// One-off: generates landing images with kie.ai (nano-banana-2) into public/images/*.webp
import sharp from "sharp";
import { writeFile } from "node:fs/promises";

const KEY = process.env.KIE_API_KEY;
const style = "Cinematic editorial photography, deep ink navy (#0c1a2a) shadows with a single electric lime (#c9f227) accent light, cool clean tones, no text, no logos, no watermarks.";
const jobs = [
  ["hero", "16:9", 2000, `A dark studio wall covered in a grid of glowing vertical smartphone screens playing short-form product videos, a faint circular radar sweep of lime light passing across them. Large calm dark empty area in the center for headline text. ${style}`],
  ["feed", "4:5", 900, `Close-up of a hand holding a smartphone scrolling a vertical video ad feed, product demo on screen, soft lime rim light, blurred dark desk background. ${style}`],
  ["storyboard", "16:9", 1600, `Top-down view of a creative strategist's desk with printed storyboard frames of a product video laid in a row, sticky notes, a phone on a small unbranded tripod. No brand names anywhere. Bright neutral daylight with ink navy desk surface. ${style}`],
  ["creator", "4:5", 900, `A UGC creator in a bright minimal room filming herself holding a skincare product with a phone on a ring light, candid and natural. ${style}`],
];

async function run([name, ratio, width, prompt]) {
  const r = await fetch("https://api.kie.ai/api/v1/jobs/createTask", {
    method: "POST",
    headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model: "nano-banana-2", input: { prompt, aspect_ratio: ratio, output_format: "png" } }),
  });
  const j = await r.json();
  const id = j.data?.taskId;
  if (!id) throw new Error(`${name}: ${JSON.stringify(j)}`);
  for (let i = 0; i < 90; i++) {
    await new Promise((s) => setTimeout(s, 4000));
    const d = (await (await fetch(`https://api.kie.ai/api/v1/jobs/recordInfo?taskId=${id}`, { headers: { Authorization: `Bearer ${KEY}` } })).json()).data;
    if (d?.state === "fail") throw new Error(`${name}: ${d.failMsg}`);
    if (d?.state === "success") {
      const url = JSON.parse(d.resultJson).resultUrls[0];
      const buf = Buffer.from(await (await fetch(url)).arrayBuffer());
      await writeFile(`public/images/${name}.webp`, await sharp(buf).resize({ width }).webp({ quality: 78 }).toBuffer());
      return console.log("ok", name);
    }
  }
  throw new Error(`${name}: timeout`);
}

const only = process.argv.slice(2);
const res = await Promise.allSettled(jobs.filter((j) => !only.length || only.includes(j[0])).map(run));
res.forEach((r) => r.status === "rejected" && console.error(r.reason.message));
