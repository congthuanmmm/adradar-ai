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
          <svg width="72" height="72" viewBox="0 0 64 64" fill="none">
            <g stroke="#38e8d0" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 12 L22 21" />
              <path d="M52 12 L42 21" />
              <circle cx="21" cy="32" r="10" />
            </g>
            <g stroke="#7c6bff" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="43" cy="32" r="10" />
              <path d="M48.5 39.5 L56 47" />
            </g>
            <path d="M28 46 H36 L32 52 Z" fill="#5aa9e8" />
            <circle cx="21" cy="32" r="3.5" fill="#38e8d0" />
            <circle cx="43" cy="32" r="3.5" fill="#7c6bff" />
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
