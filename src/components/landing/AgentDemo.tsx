"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { AGENT_DEMO as D } from "@/lib/agentDemo";

const CLIENTS = [
  { id: "claude", name: "Claude", dot: "#D97757", bg: "#1F1E1D", bubble: "#2B2A27", font: "font-serif" },
  { id: "chatgpt", name: "ChatGPT", dot: "#10A37F", bg: "#212121", bubble: "#303030", font: "" },
] as const;

const compact = (n: number) => new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(n);

// Phases: 0 typing, 1 search running, 2 search done, 3 teardown running, 4 teardown done, 5 answer
const TIMELINE = [0, 930, 870, 1070, 870, 600];

function ToolCall({ name, args, done }: { name: string; args: string; done: boolean }) {
  return (
    <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-black/30 px-3 py-2 font-mono text-[12px] text-zinc-600">
      <span aria-hidden className={`h-2 w-2 shrink-0 rounded-full ${done ? "bg-cyan" : "animate-pulse bg-amber-300"}`} />
      <span className="truncate">
        <span className="text-zinc-800">viralowl.{name}</span> {args}
      </span>
      <span className="ml-auto shrink-0 text-[11px]">{done ? "done" : "running…"}</span>
    </div>
  );
}

const RECORDINGS: Record<string, { src: string; poster: string; aspect: string; label: string; transcript: string[] }> = {
  claude: {
    src: "/demo/claude-demo.mp4",
    poster: "/demo/claude-demo.webp",
    aspect: "aspect-[1280/806]",
    label: "Screen recording: Claude uses the ViralOwl connector to find viral videos and Facebook ads for light-up Christmas pajamas, tear down the top Reel and write 3 hooks",
    transcript: [
      "Claude called ViralOwl and answered: the strongest example is a Hello Kitty glow pajama Reel with 3.5M views since Nov 24. Other viral videos: glowmimi.co 713K views, dollglow.iig 405K, Glowzy on Facebook 29K.",
      "Related Facebook ads by days running: Pajamas By Jenny Schnauzer set (48 days), Pajamas By Jenny Maltese set (42 days, 5 variants), Tipsy Elves holiday sale (32 days), JoyLink Creators (27 days).",
      "Teardown of the 3.5M Reel: countdown in a mall, banner reveal, lights off, glowing mirror shot, comment keyword call to action. Three hooks to test: Countdown to dark, Open the box, Christmas photo twist.",
    ],
  },
  chatgpt: {
    src: "/demo/chatgpt-demo.mp4",
    poster: "/demo/chatgpt-demo.webp",
    aspect: "aspect-[1280/806]",
    label: "Screen recording: ChatGPT uses the ViralOwl connector to find Facebook ads and viral videos for light-up Christmas pajamas and write 3 hooks to test",
    transcript: [
      "ChatGPT called ViralOwl and answered: Facebook ads worth studying, by days running: Tipsy Elves holiday outfits up to 58% off (32 days), Mommy Wonders matching family outfits and light-up accessories (28 days), Tipsy Elves discounts and social proof (6 days), Aidealoom 40% off with a free glowing hat (3 days). These are potential winners, not verified profitable ads.",
      "Viral videos found by ViralOwl, Nov 16–30: FrozenGlow on Instagram Reels 2.3M views, WonderColorCozy on Instagram Reels 579K views, Yawifam on TikTok 164K views.",
      "Three hooks to test: These look like normal Christmas pajamas until you turn off the lights; I surprised my kids with Christmas pajamas, wait until you see their reaction; Our family Christmas photos just got a serious upgrade. Suggested test: 12–15 second vertical UGC on Facebook and Instagram Reels at $20 per day per hook.",
    ],
  },
};

const AGENTS = ["Claude", "ChatGPT", "Codex", "Cursor", "OpenClaw", "Hermes"];

export default function AgentDemo() {
  const [client, setClient] = useState<(typeof CLIENTS)[number]>(CLIENTS[0]);
  const [typed, setTyped] = useState(0);
  const [phase, setPhase] = useState(-1);
  const box = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);

  const clear = () => {
    timers.current.forEach((t) => clearTimeout(t));
    timers.current = [];
  };

  const video = useRef<HTMLVideoElement>(null);
  const win = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(true);
  const toggle = () => { const v = video.current; if (!v) return; if (v.paused) v.play().catch(() => {}); else v.pause(); };
  const feed = useRef<HTMLDivElement>(null);
  const rec = RECORDINGS[client.id];
  const recorded = !!rec;

  const play = useCallback(() => {
    clear();
    if (video.current) {
      video.current.currentTime = 0;
      video.current.playbackRate = 1.5;
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) video.current.play().catch(() => {});
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setTyped(D.prompt.length);
      setPhase(5);
      return;
    }
    setTyped(0);
    setPhase(0);
    let t = 0;
    for (let i = 1; i <= D.prompt.length; i++) timers.current.push(window.setTimeout(() => setTyped(i), (t += 19)));
    for (let p = 1; p <= 5; p++) timers.current.push(window.setTimeout(() => setPhase(p), (t += TIMELINE[p])));
  }, []);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        play();
        io.disconnect();
      }
    }, { threshold: 0.35 });
    io.observe(el);
    return () => {
      io.disconnect();
      clear();
    };
  }, [play]);

  // The recording is taller than its window: pan down through it as it plays.
  useEffect(() => {
    const v = video.current, w = win.current;
    if (!recorded || !v || !w) return;
    let raf = 0;
    const tick = () => {
      const p = v.duration ? v.currentTime / v.duration : 0;
      const e = p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2;
      v.style.transform = `translate3d(0, ${-e * Math.max(0, v.offsetHeight - w.clientHeight)}px, 0)`;
      raf = v.paused ? 0 : requestAnimationFrame(tick);
    };
    const start = () => { if (!raf) raf = requestAnimationFrame(tick); };
    v.addEventListener("play", start);
    v.addEventListener("seeked", tick);
    return () => {
      v.removeEventListener("play", start);
      v.removeEventListener("seeked", tick);
      cancelAnimationFrame(raf);
    };
  }, [recorded, client.id]);

  useEffect(() => {
    const f = feed.current;
    if (f) f.scrollTo({ top: f.scrollHeight, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [phase, typed]);

  useEffect(() => {
    if (phase >= 0) play();
    // restart when the user switches client
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [client]);

  return (
    <section aria-labelledby="agent-title" className="mx-auto flex max-w-6xl flex-col items-center px-4 py-24 text-center">
      <p className="eyebrow text-cyan">Works inside your AI assistant</p>
      <h2 id="agent-title" className="mt-3 max-w-3xl text-[clamp(2rem,4.2vw,3.4rem)] font-semibold leading-[1.05]">
        Ask in plain English. <span className="text-grad">Get real ad data back.</span>
      </h2>
      <p className="mt-4 max-w-2xl text-zinc-600">
        Connect ViralOwl to any AI agent that speaks MCP. Your agent searches live ads and viral videos, tears down the winner and writes the brief.
      </p>
      <ul aria-label="Supported AI agents" className="mt-5 flex flex-wrap justify-center gap-2 text-sm">
        {AGENTS.map((a) => (
          <li key={a} className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-zinc-500">{a}</li>
        ))}
        <li>
          <Link href="/developers#mcp" className="inline-block rounded-full px-3 py-1 text-cyan hover:underline">Setup guide →</Link>
        </li>
      </ul>

      <div role="tablist" aria-label="AI assistant" className="mt-8 inline-flex rounded-full border border-white/10 bg-white/[0.03] p-1">
        {CLIENTS.map((c) => (
          <button
            key={c.id}
            role="tab"
            id={`agent-tab-${c.id}`}
            aria-selected={client.id === c.id}
            aria-controls="agent-panel"
            tabIndex={client.id === c.id ? 0 : -1}
            onClick={() => setClient(c)}
            onKeyDown={(e) => {
              const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
              if (!d) return;
              e.preventDefault();
              const next = CLIENTS[(CLIENTS.findIndex((x) => x.id === c.id) + d + CLIENTS.length) % CLIENTS.length];
              setClient(next);
              document.getElementById(`agent-tab-${next.id}`)?.focus();
            }}
            className="flex items-center gap-2 rounded-full px-4 py-1.5 text-sm text-zinc-500 transition-colors aria-selected:bg-white/10 aria-selected:text-ink"
          >
            <span aria-hidden className="h-2 w-2 rounded-full" style={{ background: c.dot }} />
            {c.name}
          </button>
        ))}
      </div>

      <div ref={box} id="agent-panel" role="tabpanel" aria-labelledby={`agent-tab-${client.id}`} className="relative mt-6 w-full max-w-3xl text-left">
        <div aria-hidden className="pointer-events-none absolute -inset-6 -z-10 rounded-[40px] opacity-60 blur-3xl" style={{ background: `radial-gradient(60% 60% at 30% 20%, ${client.dot}33, transparent), radial-gradient(50% 50% at 80% 80%, #38E8D022, transparent)` }} />
        <div className="overflow-hidden rounded-[22px] border border-white/10 shadow-2xl shadow-black/40" style={{ background: client.bg }}>
          <div className="flex items-center gap-2 border-b border-white/5 px-4 py-3">
            <span className="h-3 w-3 rounded-full bg-[#FF5F57]" />
            <span className="h-3 w-3 rounded-full bg-[#FEBC2E]" />
            <span className="h-3 w-3 rounded-full bg-[#28C840]" />
            <span className="ml-3 text-xs text-zinc-500">{client.name} · ViralOwl connected</span>
            {recorded && (
              <button type="button" onClick={toggle} className="ml-auto rounded-full border border-white/10 px-3 py-1 text-xs text-zinc-600 transition-colors hover:text-ink">
                {paused ? "Play" : "Pause"}
              </button>
            )}
            <button type="button" onClick={() => { play(); video.current?.play().catch(() => {}); }} className={`${recorded ? "" : "ml-auto "} rounded-full border border-white/10 px-3 py-1 text-xs text-zinc-600 transition-colors hover:text-ink`}>
              Replay
            </button>
          </div>

          {rec ? (
            <div ref={win} className="relative max-h-[390px] overflow-hidden bg-white">
            <video
              key={rec.src}
              ref={video}
              src={rec.src}
              poster={rec.poster}
              muted
              playsInline
              preload="metadata"
              onClick={toggle}
              onLoadedMetadata={(e) => { e.currentTarget.defaultPlaybackRate = 1.5; e.currentTarget.playbackRate = 1.5; }}
              onPlay={() => setPaused(false)}
              onPause={() => setPaused(true)}
              aria-label={rec.label}
              className={`block ${rec.aspect} w-full cursor-pointer bg-white will-change-transform`}
            />
            <div className="sr-only">
              {rec.transcript.map((t) => <p key={t}>{t}</p>)}
            </div>
            </div>
          ) : (
          <div ref={feed} tabIndex={0} aria-label="Assistant conversation" className="flex h-[390px] flex-col [&>*]:shrink-0 gap-4 overflow-y-auto p-4 [scrollbar-width:none] md:p-6 [&::-webkit-scrollbar]:hidden" aria-live="polite">
            <div className={`ml-auto min-h-[3rem] max-w-xl self-end rounded-2xl px-4 py-3 text-[15px] text-ink ${client.font}`} style={{ background: client.bubble }}>
              {D.prompt.slice(0, Math.max(typed, 0))}
              {phase === 0 && typed < D.prompt.length && <span className="ml-0.5 inline-block h-4 w-[2px] translate-y-0.5 animate-pulse bg-ink" />}
            </div>

            {phase >= 1 && <ToolCall name={D.search.tool} args={D.search.args} done={phase >= 2} />}
            {phase >= 2 && (
              <div className="animate-[fadeUp_.4s_ease-out] overflow-x-auto rounded-xl border border-white/10 bg-black/20">
                <p className="px-4 pt-3 text-xs text-zinc-500">
                  {D.search.results} results from {D.search.sources} sources · top viral, last 7 days
                </p>
                <table className="mt-2 w-full min-w-[420px] text-left text-sm">
                  <thead className="text-xs text-zinc-500">
                    <tr><th className="px-4 py-2 font-normal">Reel</th><th className="px-4 py-2 font-normal">Views</th><th className="px-4 py-2 font-normal">Comments</th><th className="px-4 py-2 font-normal">Posted</th></tr>
                  </thead>
                  <tbody>
                    {D.search.top.map((v) => (
                      <tr key={v.creator} className={`border-t border-white/5 ${"pick" in v ? "bg-cyan/[0.06]" : ""}`}>
                        <td className="px-4 py-2 text-ink">@{v.creator}</td>
                        <td className="px-4 py-2 tabular-nums">{compact(v.views)}</td>
                        <td className="px-4 py-2 tabular-nums">{v.comments.toLocaleString("en-US")}</td>
                        <td className="px-4 py-2 text-zinc-500">{v.posted}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {phase >= 3 && <ToolCall name={D.teardown.tool} args={D.teardown.args} done={phase >= 4} />}
            {phase >= 4 && (
              <div className="grid animate-[fadeUp_.4s_ease-out] gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-white/10 bg-black/20 p-4 sm:col-span-2">
                  <p className="text-xs text-zinc-500">Hook · 0:00</p>
                  <p className="mt-1 font-medium text-ink">“{D.teardown.overlay}”</p>
                  <p className="mt-1 text-sm text-zinc-500">{D.teardown.visual}</p>
                  <p className="mt-3 text-xs text-zinc-500">Replicable formula</p>
                  <p className="mt-1 text-sm text-zinc-800">{D.teardown.formula}</p>
                </div>
                <div className="grid gap-2 rounded-xl border border-white/10 bg-black/20 p-4 text-sm">
                  <p><span className="text-xs text-zinc-500">Angle</span><br />{D.teardown.angle}</p>
                  <p><span className="text-xs text-zinc-500">Offer</span><br />{D.teardown.offer}</p>
                  <p><span className="text-xs text-zinc-500">Pacing</span><br />{D.teardown.pacing}</p>
                </div>
              </div>
            )}

            {phase >= 5 && (
              <div className={`max-w-3xl animate-[fadeUp_.4s_ease-out] space-y-2 text-[15px] leading-relaxed text-zinc-800 ${client.font}`}>
                {D.answer.map((p) => <p key={p}>{p}</p>)}
              </div>
            )}
          </div>
          )}
        </div>
      </div>

      <div className="mt-6 flex max-w-3xl flex-wrap items-center justify-center gap-x-6 gap-y-3 text-sm">
        <code className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 font-mono text-xs text-zinc-800">https://viralowl.app/api/mcp</code>
        <Link href="/developers" className="text-cyan hover:underline">Connect in 2 minutes ›</Link>
        <p className="text-xs text-zinc-500">
                    {recorded
            ? `Real screen recording of ${client.name} with ViralOwl connected over OAuth, Nov 30, 2026. Trimmed and sped up.`
            : `Replay of a real ViralOwl MCP session recorded ${D.recordedAt}. Live results change daily.`}
        </p>
      </div>
    </section>
  );
}
