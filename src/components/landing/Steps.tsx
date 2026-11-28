import Image from "next/image";

const STEPS = [
  ["Find", "Running Meta ads and 14-day viral TikTok and Shorts for any product, in one feed scored for relevance.", "/images/step-find.webp", "AdRadar search results with viral videos and running ads"],
  ["Tear down", "AI watches the video and maps the hook, transcript, storyboard, pain points, objections and offer.", "/images/step-teardown.webp", "AdRadar AI teardown with hook breakdown and storyboard"],
  ["Brief", "Get hook variations, a shot-by-shot script, CTA and ad copy written for your own product.", "/images/step-brief.webp", "AdRadar creative brief with hooks, script and ad copy"],
] as const;

export default function Steps() {
  return (
    <ol className="grid gap-6 md:grid-cols-3">
      {STEPS.map(([title, desc, src, alt], n) => (
        <li key={title} className="reveal" style={{ transitionDelay: `${n * 120}ms` }}>
          <div className="h-full overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] backdrop-blur transition-colors duration-300 hover:border-cyan/40">
            <div className="relative aspect-[4/3] border-b border-white/10">
              <Image src={src} alt={alt} fill sizes="(min-width: 768px) 33vw, 100vw" className="object-cover object-left-top" />
            </div>
            <div className="p-6">
              <span className="font-display text-sm text-cyan">0{n + 1}</span>
              <h3 className="mt-1 font-display text-2xl font-bold">{title}</h3>
              <p className="mt-2 text-zinc-600">{desc}</p>
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}
