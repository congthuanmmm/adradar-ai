"use client";

import Link from "next/link";
import { useState } from "react";
import { useSession } from "@/lib/hooks/useSession";

const HERO_AUTORUN = "hookgen-autorun";

export function setHeroAutorun(product: string) {
  try {
    sessionStorage.setItem(HERO_AUTORUN, product);
  } catch {}
}

export function takeHeroAutorun(product: string): boolean {
  try {
    if (sessionStorage.getItem(HERO_AUTORUN) !== product) return false;
    sessionStorage.removeItem(HERO_AUTORUN);
    return true;
  } catch {
    return false;
  }
}

export function useFreeTool<T>(endpoint: string) {
  const { session, ready } = useSession();
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const run = async (body: unknown) => {
    setLoading(true);
    setError(null);
    setData(null);
    try {
      const r = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(session ? { Authorization: `Bearer ${session.access_token}` } : {}) },
        body: JSON.stringify(body),
      });
      const j = await r.json().catch(() => ({ error: "Something went wrong" }));
      if (!r.ok) setError(j.error ?? "Something went wrong");
      else setData(j as T);
    } catch {
      setError("Network error, try again");
    } finally {
      setLoading(false);
    }
  };
  return { data, error, loading, run, ready, signedIn: Boolean(session) };
}

export function Unlock({ locked, what, signedIn }: { locked: number; what: string; signedIn: boolean }) {
  if (signedIn) return <SignedInCta />;
  return (
    <div className="rounded-lg border border-ink/15 bg-signal/30 p-4 text-sm">
      {locked > 0 && <p className="font-medium text-ink">🔒 {locked} more {what} hidden.</p>}
      <p className="mt-1 text-ink">Sign up free to see everything, save to swipe boards and get 3 full searches + 2 AI teardowns. No card needed.</p>
      <Link href="/login?mode=signup&next=/app" className="mt-3 inline-block rounded-md bg-ink px-4 py-2 font-medium text-white">Sign up free</Link>
    </div>
  );
}

function SignedInCta() {
  return (
    <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-4 text-sm">
      Want the full breakdown? Search this product in <Link href="/app" className="font-medium text-ink underline">AdRadar</Link> to find running ads and viral videos, run an AI teardown and save to a board.
    </div>
  );
}

export function ErrorBox({ error }: { error: string | null }) {
  if (!error) return null;
  return <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>;
}

export function ToolHeader({ emoji, title, subtitle }: { emoji: string; title: string; subtitle: string }) {
  return (
    <div className="mb-6">
      <Link href="/free-tools" className="text-sm text-zinc-500">← All free tools</Link>
      <h1 className="mt-2 text-[clamp(2.25rem,4.5vw,3.5rem)] font-bold leading-none text-ink">{emoji} {title}</h1>
      <p className="mt-2 text-zinc-600">{subtitle}</p>
    </div>
  );
}

export function Faq({ items }: { items: [string, string][] }) {
  return (
    <section className="mt-14 border-t border-zinc-200 pt-8">
      <h2 className="text-xl font-semibold">FAQ</h2>
      <dl className="mt-4 space-y-4 text-sm">
        {items.map(([q, a]) => (
          <div key={q}>
            <dt className="font-medium">{q}</dt>
            <dd className="mt-1 text-zinc-600">{a}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
