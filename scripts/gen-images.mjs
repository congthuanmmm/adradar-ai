// One-off: generates landing images with kie.ai (nano-banana-2) into public/images/*.webp
import sharp from "sharp";
import { writeFile } from "node:fs/promises";

const KEY = process.env.KIE_API_KEY;
const style = "Cinematic editorial photography, near-black (#07070C) environment lit by soft cyan (#38E8D0) and violet (#7C6BFF) accent light with a faint magenta glow, moody, premium, shallow depth of field. No text, no logos, no brand names, no watermarks, no circles or rings overlaid.";
const jobs = [
  ["hero-calm", "16:9", 2000, `Wide dark scene with only four or five large vertical smartphones floating at the far left and far right edges, heavily out of focus with soft bokeh, their screens glowing with blurred colourful product videos. The entire center two thirds of the frame is completely empty smooth near-black darkness for headline text. Minimal, calm, lots of negative space. ${style}`],
  ["feed-1", "4:5", 900, `Close-up of a hand holding a smartphone scrolling a vertical social video ad of a product demo, blurred dark desk background. ${style}`],
  ["feed-2", "4:5", 900, `A laptop on a dark desk showing a grid of many short video ad thumbnails and simple bar charts, a media buyer's hand on the trackpad. ${style}`],
  ["feed-3", "4:5", 900, `A smartphone on a small stand playing a vertical video of a creator holding a gadget, heart and comment icons glowing softly on screen, dark studio. ${style}`],
  ["storyboard", "16:9", 1600, `Top-down view of a dark desk with printed storyboard frames of a product video laid in a row, sticky notes, a pen and a phone on a small unbranded tripod. ${style}`],
  ["tool-1", "4:5", 900, `A UGC creator in a dim modern room filming herself holding a skincare bottle with a phone on a ring light, speaking an energetic hook to camera. ${style}`],
  ["tool-2", "4:5", 900, `A video editor reviewing the first seconds of a vertical video on a tablet, a timeline with frames visible, finger pointing at a frame. ${style}`],
  ["tool-3", "4:5", 900, `A marketer at a dark desk with two monitors showing walls of running social media ad creatives, coffee cup, night ambience. ${style}`],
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
