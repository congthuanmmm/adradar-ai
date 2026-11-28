"use client";

import { useEffect, useRef, useState } from "react";
import { ErrorBox, HERO_AUTORUN, Unlock, useFreeTool } from "@/components/free/shared";

type Res = { hooks: { hook: string; type: string }[]; angles: { name: string; why: string }[]; ad_copy: { primary_text: string; headline: string }[]; locked: number };

export default function HookGenerator() {
  const [product, setProduct] = useState("");
  const { data, error, loading, run, ready, signedIn } = useFreeTool<Res>("/api/free/hooks");
  const auto = useRef(false);
  useEffect(() => {
    const p = new URLSearchParams(location.search).get("product")?.trim();
    if (auto.current || !ready || !p || p.length < 2) return;
    auto.current = true;
    setProduct(p);
    if (sessionStorage.getItem(HERO_AUTORUN) !== p) return;
    sessionStorage.removeItem(HERO_AUTORUN);
    run({ product: p });
  }, [run, ready]);
  return (
    <div className="space-y-6">
      <form onSubmit={(e) => (e.preventDefault(), run({ product }))} className="flex gap-2">
        <input value={product} onChange={(e) => setProduct(e.target.value)} placeholder="e.g. posture corrector, dog paw cleaner" maxLength={120} className="flex-1 rounded-md border border-zinc-300 px-3 py-2" />
        <button disabled={loading || product.trim().length < 2} className="rounded-md bg-ink px-5 py-2 font-medium text-white disabled:opacity-50">
          {loading ? "Cooking… 🧑‍🍳" : "Generate hooks"}
        </button>
      </form>
      <ErrorBox error={error} />
      {data && (
        <>
          <section>
            <h2 className="mb-2 font-semibold">Scroll-stopping hooks</h2>
            <ol className="space-y-2">
              {data.hooks.map((h, i) => (
                <li key={i} className="flex items-start gap-3 rounded-md border border-zinc-200 bg-white p-3 text-sm">
                  <span className="font-mono text-zinc-400">{i + 1}</span>
                  <span className="flex-1">&ldquo;{h.hook}&rdquo;</span>
                  <span className="shrink-0 rounded bg-zinc-100 px-2 py-0.5 text-xs">{h.type}</span>
                  <button type="button" onClick={() => navigator.clipboard.writeText(h.hook)} className="text-xs text-ink">Copy</button>
                </li>
              ))}
            </ol>
          </section>
          <section>
            <h2 className="mb-2 font-semibold">Marketing angles</h2>
            <div className="grid gap-3 sm:grid-cols-3">
              {data.angles.map((a) => (
                <div key={a.name} className="rounded-md border border-zinc-200 bg-white p-3 text-sm">
                  <div className="font-medium">{a.name}</div>
                  <p className="mt-1 text-zinc-600">{a.why}</p>
                </div>
              ))}
            </div>
          </section>
          <section>
            <h2 className="mb-2 font-semibold">Ad copy</h2>
            {data.ad_copy.map((c, i) => (
              <div key={i} className="mb-3 rounded-md border border-zinc-200 bg-white p-3 text-sm">
                <div className="font-medium">{c.headline}</div>
                <p className="mt-1 whitespace-pre-line text-zinc-700">{c.primary_text}</p>
              </div>
            ))}
          </section>
          <Unlock locked={data.locked} what="hooks & ad copies" signedIn={signedIn} />
        </>
      )}
    </div>
  );
}
