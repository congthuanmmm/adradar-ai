"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { useMe } from "@/components/Header";
import { supabase } from "@/lib/supabase/client";
import { APP_NAME } from "@/lib/site";
import { OwlMark } from "@/components/Logo";
import { openBilling } from "@/components/PlanButton";
import { isPaidPlan } from "@/lib/plan";

const I = {
  search: "M11 19a8 8 0 1 1 5.3-2L21 21.6",
  play: "M5 4.5v15l13-7.5-13-7.5Z",
  ads: "M3 11v2a2 2 0 0 0 2 2h1l4 4V5L6 9H5a2 2 0 0 0-2 2Zm14-4a6 6 0 0 1 0 10",
  page: "M4 4h16v16H4zM4 9h16M9 9v11",
  eye: "M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z",
  board: "M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z",
  spark: "M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6",
  team: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 10a7 7 0 0 1 14 0M17 3.5a4 4 0 0 1 0 7.5M22 21a7 7 0 0 0-4-6.3",
  code: "m8 7-5 5 5 5M16 7l5 5-5 5",
  book: "M4 5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2V5Zm0 16a2 2 0 0 1 2-2h14",
  library: "M4 4h4v16H4zM10 4h4v16h-4zM16 5l4 1-3 14-4-1z",
  shield: "M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6l-8-3Z",
  bag: "M5 8h14l-1 12H6L5 8Zm4 0V6a3 3 0 0 1 6 0v2",
};

type Item = { href: string; label: string; icon: keyof typeof I; tab?: string };
const GROUPS: { title: string; items: Item[] }[] = [
  { title: "Discover", items: [
    { href: "/app", label: "Search", icon: "search", tab: "" },
    { href: "/app?tab=viral", label: "Viral videos", icon: "play", tab: "viral" },
    { href: "/app?tab=tiktok_ads", label: "TikTok Ads", icon: "ads", tab: "tiktok_ads" },
  ] },
  { title: "Research", items: [
    { href: "/app/landing", label: "Landing pages", icon: "page" },
    { href: "/app/watchlist", label: "Watchlist", icon: "eye" },
    { href: "/app/tracker", label: "Product tracker", icon: "bag" },
  ] },
  { title: "Library", items: [
    { href: "/app/library", label: "Library", icon: "library" },
    { href: "/app/boards", label: "Boards", icon: "board" },
    { href: "/app/teardowns", label: "Teardowns", icon: "spark" },
  ] },
  { title: "Workspace", items: [
    { href: "/app/team", label: "Team", icon: "team" },
    { href: "/app/settings", label: "API & MCP", icon: "code" },
    { href: "/developers", label: "Docs", icon: "book" },
  ] },
];

function Icon({ d }: { d: string }) {
  return (
    <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
      <path d={d} />
    </svg>
  );
}

function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2 font-display text-xl font-bold tracking-tight">
      <OwlMark size={26} />
      {APP_NAME}
    </Link>
  );
}

function NavLinks({ admin, onNavigate }: { admin: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  const tab = useSearchParams().get("tab") ?? "";
  const active = (it: Item) =>
    it.tab !== undefined ? pathname === "/app" && (tab === it.tab || (it.tab === "" && !["viral", "tiktok_ads"].includes(tab))) : pathname === it.href || pathname.startsWith(`${it.href}/`);
  const groups = admin ? [...GROUPS, { title: "Admin", items: [{ href: "/admin", label: "Spend & sources", icon: "shield" as const }] }] : GROUPS;
  return (
    <nav aria-label="App" className="space-y-6">
      {groups.map((g) => (
        <div key={g.title}>
          <p className="px-3 pb-2 eyebrow text-zinc-500">{g.title}</p>
          <ul className="space-y-0.5">
            {g.items.map((it) => (
              <li key={it.href}>
                <Link
                  href={it.href}
                  onClick={onNavigate}
                  aria-current={active(it) ? "page" : undefined}
                  className="group relative flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-zinc-600 transition-colors hover:bg-white/[0.04] hover:text-ink aria-[current=page]:bg-gradient-to-r aria-[current=page]:from-cyan/[0.14] aria-[current=page]:to-violet/[0.06] aria-[current=page]:text-ink"
                >
                  <span aria-hidden className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full bg-cyan opacity-0 transition-opacity group-aria-[current=page]:opacity-100" />
                  <Icon d={I[it.icon]} />
                  {it.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function Credits({ me, token }: { me: ReturnType<typeof useMe>["me"]; token?: string }) {
  const signedIn = !!token;
  const signOut = () => supabase.auth.signOut().then(() => (location.href = "/"));
  if (!signedIn)
    return (
      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm">
        <p className="text-zinc-600">New accounts get 3 searches and 2 AI teardowns free.</p>
        <Link href="/login?mode=signup&next=/app" className="btn-grad mt-3 block rounded-full py-2 text-center font-medium">Sign up free</Link>
        <Link href="/login?next=/app" className="mt-2 block text-center text-xs text-zinc-600 hover:text-ink">Sign in</Link>
      </div>
    );
  return (
    <div className="rounded-2xl border border-white/10 bg-gradient-to-b from-violet/[0.12] to-white/[0.02] p-4 text-sm">
      <p className="eyebrow text-zinc-500">Credits</p>
      <dl className="mt-2 grid grid-cols-2 gap-2">
        <div><dt className="text-xs text-zinc-500">Searches</dt><dd className="font-display text-2xl font-bold">{me?.search_credits ?? "–"}</dd></div>
        <div><dt className="text-xs text-zinc-500">Teardowns</dt><dd className="font-display text-2xl font-bold">{me?.teardown_credits ?? "–"}</dd></div>
      </dl>
      {isPaidPlan(me?.plan) && token ? (
        <button type="button" onClick={() => openBilling(token)} className="mt-3 block w-full rounded-full border border-white/15 py-2 text-center font-medium capitalize hover:border-cyan/60">{me?.plan} plan · Billing</button>
      ) : (
        <Link href="/pricing" className="btn-grad mt-3 block rounded-full py-2 text-center font-medium">Upgrade</Link>
      )}
      <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/10 pt-3 text-xs text-zinc-500">
        <span className="truncate" title={me?.email}>{me?.email}</span>
        <button type="button" onClick={signOut} className="shrink-0 hover:text-ink">Sign out</button>
      </div>
    </div>
  );
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  const [tick, setTick] = useState(0);
  const { session, ready, me } = useMe(tick);
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const bump = () => setTick((n) => n + 1);
    window.addEventListener("viralowl:me", bump);
    return () => window.removeEventListener("viralowl:me", bump);
  }, []);
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && (setOpen(false), menuRef.current?.focus());
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  const side = (
    <>
      <div className="flex-1 overflow-y-auto px-3 py-5 [scrollbar-color:rgba(255,255,255,0.15)_transparent] [scrollbar-width:thin]">
        <Suspense><NavLinks admin={!!me?.admin} onNavigate={() => setOpen(false)} /></Suspense>
      </div>
      <div className="p-3">{ready && <Credits me={me} token={session?.access_token} />}</div>
    </>
  );

  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-white/10 bg-[rgba(9,9,16,0.72)] backdrop-blur-xl lg:flex">
        <div className="px-6 pb-1 pt-5"><Logo /></div>
        {side}
      </aside>

      <div className="min-w-0 flex-1">
        <div className="sticky top-0 z-30 flex items-center gap-3 border-b border-white/10 bg-[rgba(7,7,12,0.85)] px-4 py-3 backdrop-blur-xl lg:hidden">
          <Logo />
          {me && <span className="ml-auto rounded-full border border-white/10 px-3 py-1 text-xs text-zinc-700">{me.search_credits} searches · {me.teardown_credits} teardowns</span>}
          <button ref={menuRef} type="button" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)} className={`${me ? "" : "ml-auto"} flex h-9 w-9 items-center justify-center rounded-full border border-white/10`}>
            <svg aria-hidden width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><path d="M2 4h12M2 8h12M2 12h12" /></svg>
          </button>
        </div>
        <Suspense>{children}</Suspense>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="App menu">
          <button type="button" aria-label="Close menu" tabIndex={-1} onClick={() => setOpen(false)} className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
          <aside className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] animate-[slideIn_.2s_ease-out] flex-col border-r border-white/10 bg-[#0a0a13]">
            <div className="flex items-center justify-between px-5 pt-4">
              <Logo />
              <button ref={closeRef} type="button" aria-label="Close menu" onClick={() => setOpen(false)} className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10">
                <svg aria-hidden width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><path d="M3 3l10 10M13 3 3 13" /></svg>
              </button>
            </div>
            {side}
          </aside>
        </div>
      )}
    </div>
  );
}
