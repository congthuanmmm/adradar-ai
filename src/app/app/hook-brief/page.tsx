"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { useSession } from "@/lib/hooks/useSession";
import { HOOK_BRIEF_PATH, readHookBriefSource, type HookBriefSource } from "@/lib/hookBrief";
import { trackSeo } from "@/lib/seoEvents";

export default function HookBriefPage() {
  const { session, ready } = useSession();
  const [source, setSource] = useState<HookBriefSource | null | undefined>(undefined);
  const [draft, setDraft] = useState<string | null>(null);
  const [copyStatus, setCopyStatus] = useState("");
  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (!ready) return;
    if (!session) {
      location.replace(`/login?mode=signup&next=${encodeURIComponent(HOOK_BRIEF_PATH)}`);
      return;
    }
    setSource(readHookBriefSource());
  }, [ready, session]);

  function createDraft(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!source || !session) return;
    const form = new FormData(e.currentTarget);
    const product = String(form.get("product") ?? "").trim();
    const audience = String(form.get("audience") ?? "").trim();
    const cta = String(form.get("cta") ?? "").trim();
    if (!product || !audience || !cta) {
      setFormError("Fill in the product, target audience and call to action.");
      return;
    }
    setFormError("");

    setDraft([
      `UGC brief for ${product}`,
      `Audience: ${audience}`,
      `Reference video: ${source.video}`,
      "",
      `Opening line: ${source.opening || "[Write a first line that names the viewer’s problem.]"}`,
      ...(source.observation ? [`Hook note: ${source.observation}`] : []),
      "",
      "Shot ideas",
      `0–3 sec: ${source.visual ? `Adapt the reference opening to your product. Reference visual: ${source.visual}` : "Show the problem before the product reveal."}`,
      `3–15 sec: Show ${product} solving the problem in a close-up demonstration.`,
      "15–25 sec: Show the result or add a side-by-side comparison.",
      `25–30 sec: Keep the product in frame and say “${cta}”.`,
    ].join("\n"));
    if (draft === null) trackSeo("brief", "completed", "hook-analyzer");
    setCopyStatus("");
  }

  async function copyDraft() {
    if (!draft) return;
    try {
      await navigator.clipboard.writeText(draft);
      setCopyStatus("Brief copied.");
    } catch {
      setCopyStatus("Couldn’t copy automatically. Select the draft text and copy it.");
    }
  }

  return (
    <section className="mx-auto max-w-3xl space-y-6 px-4 py-10">
      <h1 className="font-display text-3xl font-bold">UGC brief draft</h1>
      {!ready || !session || source === undefined ? (
        <p role="status">Loading your hook analysis…</p>
      ) : source === null ? (
        <p>Analyze a video in this tab to start a draft. <Link className="underline" href="/free-tools/hook-analyzer">Open Hook Analyzer</Link></p>
      ) : (
        <>
          <div className="space-y-2 rounded-lg border border-zinc-200 bg-surface p-4 text-sm">
            <h2 className="font-semibold">Reference video</h2>
            <p className="break-all">{source.video}</p>
            {source.observation && <p>{source.observation}</p>}
          </div>
          <form onSubmit={createDraft} className="grid gap-4 rounded-lg border border-zinc-200 bg-surface p-4">
            <label className="grid gap-1 text-sm font-medium">
              Product
              <input name="product" required maxLength={100} className="rounded-md border border-zinc-300 px-3 py-2" />
            </label>
            <label className="grid gap-1 text-sm font-medium">
              Target audience
              <input name="audience" required maxLength={200} className="rounded-md border border-zinc-300 px-3 py-2" />
            </label>
            <label className="grid gap-1 text-sm font-medium">
              Call to action
              <input name="cta" required maxLength={200} className="rounded-md border border-zinc-300 px-3 py-2" />
            </label>
            <button className="justify-self-start rounded-md btn-grad px-4 py-2 font-medium">{draft === null ? "Create draft" : "Rebuild draft"}</button>
            {formError && <p role="alert" className="text-sm text-red-500">{formError}</p>}
          </form>
          {draft !== null && (
            <div className="grid gap-3">
              <label htmlFor="ugc-brief-draft" className="font-semibold">Edit your brief</label>
              <textarea id="ugc-brief-draft" rows={15} value={draft} onChange={(e) => { setDraft(e.target.value); setCopyStatus(""); }} className="w-full rounded-md border border-zinc-300 bg-surface p-3 text-sm" />
              <button type="button" disabled={!draft.trim()} onClick={copyDraft} className="justify-self-start rounded-md btn-grad px-4 py-2 font-medium disabled:opacity-50">Copy brief</button>
              <p role="status" className="text-sm">{copyStatus}</p>
            </div>
          )}
        </>
      )}
    </section>
  );
}
