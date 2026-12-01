"use client";

import { useRef } from "react";
import { useScrollProgress } from "@/lib/hooks/useScrollProgress";

/** White line slides in from the left, gradient line from the right; they meet as the heading reaches mid-screen. */
export default function MergeHeadline({ white, color }: { white: string; color: string }) {
  const box = useRef<HTMLHeadingElement>(null);
  const left = useRef<HTMLSpanElement>(null);
  const right = useRef<HTMLSpanElement>(null);

  useScrollProgress(
    box,
    (r, vh) => (vh - r.top) / (vh * 0.55),
    (p) => {
      const e = 1 - (1 - p) ** 3;
      const off = (1 - e) * 60;
      if (left.current) Object.assign(left.current.style, { transform: `translate3d(${-off}vw,0,0)`, opacity: String(0.15 + 0.85 * e) });
      if (right.current) Object.assign(right.current.style, { transform: `translate3d(${off}vw,0,0)`, opacity: String(0.15 + 0.85 * e) });
    },
  );

  return (
    <h2 ref={box} className="max-w-4xl text-balance text-[clamp(2.25rem,5vw,4.5rem)] font-semibold leading-[1.02]">
      <span ref={left} className="block will-change-transform">{white}</span>
      <span ref={right} className="text-grad block will-change-transform">{color}</span>
    </h2>
  );
}
