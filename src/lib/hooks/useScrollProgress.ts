"use client";

import { useEffect, type RefObject } from "react";

/** Calls `onProgress` with a 0–1 value on every animation frame where `ref`'s scroll position changed. Skipped when reduced motion is on. */
export function useScrollProgress(ref: RefObject<HTMLElement | null>, measure: (rect: DOMRect, vh: number) => number, onProgress: (p: number) => void) {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    let last = -1;
    const tick = () => {
      raf = 0;
      const el = ref.current;
      if (!el) return;
      const p = Math.min(1, Math.max(0, measure(el.getBoundingClientRect(), innerHeight)));
      if (Math.abs(p - last) > 0.0005) onProgress((last = p));
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(tick); };
    tick();
    addEventListener("scroll", on, { passive: true });
    addEventListener("resize", on);
    return () => {
      removeEventListener("scroll", on);
      removeEventListener("resize", on);
      cancelAnimationFrame(raf);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
