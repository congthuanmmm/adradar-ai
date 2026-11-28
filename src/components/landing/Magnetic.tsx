"use client";

import Link from "next/link";
import { useRef } from "react";

export default function MagneticLink({ href, className, children }: { href: string; className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLAnchorElement>(null);
  const move = (e: React.PointerEvent) => {
    const el = ref.current;
    if (!el || e.pointerType !== "mouse" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = el.getBoundingClientRect();
    el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.25}px, ${(e.clientY - r.top - r.height / 2) * 0.35}px)`;
  };
  const reset = () => ref.current && (ref.current.style.transform = "");
  return (
    <Link ref={ref} href={href} onPointerMove={move} onPointerLeave={reset} className={`inline-block transition-transform duration-200 ease-out ${className ?? ""}`}>
      {children}
    </Link>
  );
}
