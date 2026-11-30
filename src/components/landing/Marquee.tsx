const PLATFORMS = [
  ["meta", "Meta Ad Library"],
  ["facebook", "Facebook"],
  ["instagram", "Instagram"],
  ["tiktok", "TikTok"],
  ["youtube", "YouTube Shorts"],
  ["googlegemini", "Gemini AI"],
] as const;

export default function Marquee() {
  const items = [...PLATFORMS, ...PLATFORMS];
  return (
    <section aria-label="Data sources" className="marquee py-8">
      <ul className="marquee-track">
        {items.map(([slug, name], i) => (
          <li key={i} aria-hidden={i >= PLATFORMS.length} className="flex items-center gap-3 whitespace-nowrap text-base text-zinc-500">
            <span
              className="h-5 w-5 bg-zinc-400"
              style={{ mask: `url(/logos/${slug}.svg) center/contain no-repeat`, WebkitMask: `url(/logos/${slug}.svg) center/contain no-repeat` }}
            />
            <b className="font-display font-medium text-zinc-400">{name}</b>
            <span className="mq-dot ml-8 h-1.5 w-1.5 rounded-full bg-cyan/60" />
          </li>
        ))}
      </ul>
    </section>
  );
}
