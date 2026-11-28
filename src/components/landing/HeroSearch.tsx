"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { setHeroAutorun } from "@/components/free/shared";

export default function HeroSearch() {
  const router = useRouter();
  const [q, setQ] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (q.trim().length < 2) return;
        setHeroAutorun(q.trim());
        router.push(`/free-tools/hook-generator?product=${encodeURIComponent(q.trim())}`);
      }}
      className="mx-auto flex w-full max-w-xl items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] p-2 shadow-2xl shadow-black/40 backdrop-blur-xl transition-colors duration-200 focus-within:border-cyan/60"
    >
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Type a product, e.g. posture corrector"
        aria-label="Product name"
        className="min-w-0 flex-1 bg-transparent px-4 py-2 text-base text-ink outline-none placeholder:text-zinc-500"
      />
      <button className="shrink-0 btn-grad rounded-full px-5 py-2.5 font-medium">Get free hooks</button>
    </form>
  );
}
