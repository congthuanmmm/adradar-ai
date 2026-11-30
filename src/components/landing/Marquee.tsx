const PLATFORMS = [
  ["meta", "Meta Ad Library", "linear-gradient(90deg,#0064E0,#0082FB)"],
  ["facebook", "Facebook", "#0866FF"],
  ["instagram", "Instagram", "linear-gradient(45deg,#FEDA75,#FA7E1E 25%,#D62976 50%,#962FBF 75%,#4F5BD5)"],
  ["tiktok", "TikTok", "#FFFFFF"],
  ["youtube", "YouTube Shorts", "#FF0033"],
  ["googlegemini", "Gemini AI", "linear-gradient(135deg,#4796E3,#9177C7 55%,#CA6673)"],
] as const;

export default function Marquee() {
  const items = [...PLATFORMS, ...PLATFORMS];
  return (
    <section aria-label="Data sources" className="mx-auto w-full max-w-6xl px-4 py-10">
      <p className="text-center font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-500">Live data from</p>
      <div className="marquee mt-5">
      <ul className="marquee-track">
        {items.map(([slug, name, color], i) => (
          <li key={i} aria-hidden={i >= PLATFORMS.length} className="flex items-center gap-3 whitespace-nowrap text-base text-zinc-500">
            <span style={slug === "tiktok" ? { filter: "drop-shadow(-1px -1px 0 #25F4EE) drop-shadow(1px 1px 0 #FE2C55)" } : undefined}>
              <span
                className="block h-5 w-5"
                style={{ background: color, mask: `url(/logos/${slug}.svg) center/contain no-repeat`, WebkitMask: `url(/logos/${slug}.svg) center/contain no-repeat` }}
              />
            </span>
            <b className="font-display font-medium text-zinc-700">{name}</b>
            <span className="mq-dot ml-8 h-1.5 w-1.5 rounded-full bg-cyan/60" />
          </li>
        ))}
      </ul>
      </div>
    </section>
  );
}
