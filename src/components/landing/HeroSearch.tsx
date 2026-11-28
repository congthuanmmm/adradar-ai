"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { HERO_AUTORUN } from "@/components/free/shared";

export default function HeroSearch() {
  const router = useRouter();
  const [q, setQ] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (q.trim().length < 2) return;
        sessionStorage.setItem(HERO_AUTORUN, q.trim());
        router.push(`/free-tools/hook-generator?product=${encodeURIComponent(q.trim())}`);
      }}
      className="mx-auto flex w-full max-w-xl items-center gap-2 rounded-xl bg-white p-2 shadow-2xl shadow-black/30"
    >
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Type a product, e.g. posture corrector"
        aria-label="Product name"
        className="min-w-0 flex-1 bg-transparent px-3 py-2 text-base text-ink outline-none placeholder:text-zinc-500"
      />
      <button className="shrink-0 rounded-lg bg-ink px-5 py-2.5 font-medium text-white transition-colors duration-150 hover:bg-ink-soft">Get free hooks</button>
    </form>
  );
}
