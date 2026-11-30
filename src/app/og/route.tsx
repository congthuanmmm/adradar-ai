import { ImageResponse } from "next/og";

export const runtime = "edge";

export function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const title = (q.get("title") ?? "Winning ads & viral videos into creative briefs").slice(0, 110);
  const kicker = (q.get("kicker") ?? "").slice(0, 40);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: "linear-gradient(135deg,#07070c 0%,#141030 55%,#0b2a2a 100%)", color: "#f4f4f8", fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <svg width="72" height="72" viewBox="0 0 64 64">
            <rect width="64" height="64" rx="14" fill="#f4f4f8" />
            <path transform="skewX(-12) translate(8 0)" d="M8 15 H21 L30 40 L39 15 H52 L37 51 H23 Z" fill="#07070c" />
            <path d="M6 38 L58 19" stroke="#f4f4f8" strokeWidth="2.6" />
            <path d="M6 45 L58 26" stroke="#f4f4f8" strokeWidth="2.6" />
          </svg>
          <div style={{ fontSize: 40, fontWeight: 700 }}>ViralOwl</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {kicker ? <div style={{ fontSize: 28, color: "#38e8d0", textTransform: "uppercase", letterSpacing: 3 }}>{kicker}</div> : null}
          <div style={{ fontSize: title.length > 60 ? 60 : 72, fontWeight: 700, lineHeight: 1.1 }}>{title}</div>
        </div>
        <div style={{ fontSize: 26, color: "#a1a1b5" }}>viralowl.app · Meta ads · TikTok · Reels · Shorts · AI teardowns</div>
      </div>
    ),
    { width: 1200, height: 630, headers: { "Cache-Control": "public, max-age=86400, s-maxage=604800" } },
  );
}
