"use client";

import { useState } from "react";
import ResourceCard from "@/components/resources/ResourceCard";
import type { Resource } from "@/lib/resources";

export default function ResourceGrid({ items, topics, types }: { items: Resource[]; topics: readonly (readonly [string, string])[]; types: string[] }) {
  const [type, setType] = useState("All");
  const [topic, setTopic] = useState("all");
  const list = items.filter((r) => (type === "All" || r.type === type) && (topic === "all" || r.topic === topic));
  const chip = (on: boolean) => `rounded-full border px-4 py-1.5 text-sm transition-colors duration-150 ${on ? "border-cyan/60 bg-cyan/10 text-ink" : "border-white/10 text-zinc-600 hover:border-white/30 hover:text-ink"}`;
  return (
    <>
      <div className="mt-8 flex flex-wrap gap-2" role="group" aria-label="Filter by type">
        {["All", ...types].map((t) => (
          <button key={t} type="button" aria-pressed={type === t} onClick={() => setType(t)} className={chip(type === t)}>{t === "All" ? "All types" : `${t}s`}</button>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Filter by goal">
        {[["all", "Any goal"] as const, ...topics].map(([k, l]) => (
          <button key={k} type="button" aria-pressed={topic === k} onClick={() => setTopic(k)} className={chip(topic === k)}>{l}</button>
        ))}
      </div>
      <p className="mt-6 text-sm text-zinc-500" aria-live="polite">{list.length} {list.length === 1 ? "resource" : "resources"}</p>
      <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((r) => <ResourceCard key={r.href} r={r} />)}
      </div>
    </>
  );
}
