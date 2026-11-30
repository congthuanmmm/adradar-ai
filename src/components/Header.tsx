"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { authFetch, useSession } from "@/lib/hooks/useSession";
import { supabase } from "@/lib/supabase/client";
import { APP_NAME } from "@/lib/site";
import { OwlMark } from "@/components/Logo";
import { FREE_TOOL_LINKS, PRODUCT_LINKS, RESOURCE_LINKS, SOLUTION_LINKS, TOP_LINKS, type NavLink } from "@/lib/nav";

type Me = { email: string; admin: boolean; search_credits: number; teardown_credits: number };

export function useMe(refreshKey = 0) {
  const { session, ready } = useSession();
  const [me, setMe] = useState<Me | null>(null);
  useEffect(() => {
    if (!session) return setMe(null);
    authFetch(session.access_token, "/api/me").then(async (r) => r.ok && setMe(await r.json()));
  }, [session, refreshKey]);
  return { session, ready, me };
}

const APP_LINKS: [string, string][] = [
  ["/app", "Search"],
  ["/app/boards", "Boards"],
  ["/app/teardowns", "Teardowns"],
  ["/app/landing", "Landing pages"],
  ["/app/watchlist", "Watchlist"],
  ["/app/team", "Team"],
  ["/app/settings", "API"],
];

const MENUS: { label: string; links: NavLink[]; all?: [string, string] }[] = [
  { label: "Product", links: PRODUCT_LINKS },
  { label: "Solutions", links: SOLUTION_LINKS },
  { label: "Free tools", links: FREE_TOOL_LINKS, all: ["/free-tools", "All free tools →"] },
  { label: "Resources", links: RESOURCE_LINKS, all: ["/resources", "All resources →"] },
];

function Dropdown({ label, links, all, open, setOpen }: (typeof MENUS)[number] & { open: boolean; setOpen: (v: string | null) => void }) {
  const hoverAt = useRef(0);
  return (
    <div
      className="relative"
      onMouseEnter={() => {
        hoverAt.current = Date.now();
        setOpen(label);
      }}
      onMouseLeave={() => setOpen(null)}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen(open && Date.now() - hoverAt.current > 600 ? null : label)}
        className="flex items-center gap-1 rounded-full px-3 py-2 text-zinc-600 transition-colors duration-150 hover:text-ink aria-expanded:text-ink"
      >
        {label}
        <svg aria-hidden width="10" height="10" viewBox="0 0 10 10" className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`}>
          <path d="M2 3.5 5 6.5 8 3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </button>
      {open && (
        <div className="absolute left-0 top-full z-40 pt-2">
          <div className="w-[22rem] rounded-2xl border border-white/10 bg-[rgba(12,12,21,0.96)] p-2 shadow-2xl shadow-black/60 backdrop-blur-xl">
            {links.map((l) => (
              <Link key={l.href} href={l.href} onClick={() => setOpen(null)} className="block rounded-xl px-3 py-2.5 transition-colors duration-150 hover:bg-white/[0.05] focus-visible:bg-white/[0.05]">
                <span className="block font-medium text-ink">{l.label}</span>
                <span className="mt-0.5 block text-xs leading-snug text-zinc-500">{l.desc}</span>
              </Link>
            ))}
            {all && (
              <Link href={all[0]} onClick={() => setOpen(null)} className="mt-1 block border-t border-white/10 px-3 pb-1 pt-3 text-xs font-semibold text-cyan">
                {all[1]}
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function Header({ refreshKey = 0 }: { refreshKey?: number }) {
  const { session, ready, me } = useMe(refreshKey);
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [mobile, setMobile] = useState(false);
  const navRef = useRef<HTMLDivElement>(null);
  const inApp = pathname?.startsWith("/app") || pathname?.startsWith("/admin");

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const trigger = navRef.current?.querySelector<HTMLButtonElement>('button[aria-haspopup][aria-expanded="true"]');
      if (trigger?.parentElement?.contains(document.activeElement)) trigger.focus();
      setOpen(null);
      setMobile(false);
    };
    const onClick = (e: MouseEvent) => navRef.current && !navRef.current.contains(e.target as Node) && setOpen(null);
    document.addEventListener("keydown", onKey);
    document.addEventListener("click", onClick);
    return () => (document.removeEventListener("keydown", onKey), document.removeEventListener("click", onClick));
  }, []);
  useEffect(() => setMobile(false), [pathname]);

  const shell = pathname === "/app" || pathname?.startsWith("/app/");
  useEffect(() => {
    if (shell && refreshKey) window.dispatchEvent(new Event("viralowl:me"));
  }, [shell, refreshKey]);

  const muted = "text-zinc-600 transition-colors duration-150 hover:text-ink";
  const signOut = () => supabase.auth.signOut().then(() => (location.href = "/"));

  if (shell) return null;

  return (
    <>
      {ready && !session && !inApp && (
        <div className="relative z-30 border-b border-white/10 bg-gradient-to-r from-cyan/10 via-violet/10 to-magenta/10 px-4 py-2 text-center text-xs text-zinc-700 sm:text-sm">
          New accounts get <b className="text-ink">3 free searches + 2 AI teardowns</b>.{" "}
          <Link href="/login?mode=signup" className="font-semibold text-cyan hover:underline">Sign up ›</Link>
        </div>
      )}
      <header
        className={`sticky top-0 z-30 border-b transition-[background-color,border-color] duration-300 ${
          scrolled || mobile ? "border-white/10 bg-[rgba(7,7,12,0.82)] backdrop-blur-xl" : "border-transparent bg-transparent"
        }`}
      >
        <div ref={navRef} className={`mx-auto flex max-w-7xl items-center gap-4 px-4 text-sm transition-[padding] duration-300 ${scrolled ? "py-2.5" : "py-4"}`}>
          <Link href="/" className="flex shrink-0 items-center gap-2 font-display text-xl font-bold tracking-tight">
            <OwlMark size={26} />
            {APP_NAME}
          </Link>

          {inApp && session ? (
            <nav aria-label="App" className="flex min-w-0 gap-4 overflow-x-auto whitespace-nowrap">
              {APP_LINKS.map(([h, l]) => (
                <Link key={h} href={h} aria-current={pathname === h ? "page" : undefined} className={`${muted} aria-[current=page]:text-ink`}>{l}</Link>
              ))}
            </nav>
          ) : (
            <nav aria-label="Main" className="hidden items-center lg:flex">
              {MENUS.map((m) => <Dropdown key={m.label} {...m} open={open === m.label} setOpen={setOpen} />)}
              {TOP_LINKS.map((l) => <Link key={l.href} href={l.href} className={`rounded-full px-3 py-2 ${muted}`}>{l.label}</Link>)}
            </nav>
          )}

          <div className="ml-auto flex items-center gap-3">
            {me && (
              <span className="hidden rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-xs text-zinc-700 md:inline">
                {me.search_credits} searches · {me.teardown_credits} teardowns
              </span>
            )}
            {me?.admin && <Link href="/admin" className={`hidden sm:inline ${muted}`}>Admin</Link>}
            {session ? (
              <>
                {!inApp && <Link href="/app" className="btn-grad hidden rounded-full px-4 py-1.5 font-medium sm:inline">Dashboard</Link>}
                <button className={`hidden sm:inline ${muted}`} onClick={signOut}>Sign out</button>
              </>
            ) : (
              <>
                <Link href="/login" className={`hidden sm:inline ${muted}`}>Sign in</Link>
                <Link href="/login?mode=signup" className="btn-grad rounded-full px-4 py-1.5 font-medium">Sign up</Link>
              </>
            )}
            <button
              type="button"
              aria-label={mobile ? "Close menu" : "Open menu"}
              aria-expanded={mobile}
              onClick={() => setMobile(!mobile)}
              className={`${inApp && session ? "sm:hidden" : "lg:hidden"} flex h-9 w-9 items-center justify-center rounded-full border border-white/10`}
            >
              <svg aria-hidden width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
                {mobile ? <path d="M3 3l10 10M13 3 3 13" /> : <path d="M2 4h12M2 8h12M2 12h12" />}
              </svg>
            </button>
          </div>
        </div>

        {mobile && (
          <div className="max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-white/10 px-4 pb-6 pt-2 text-sm">
            {session && (
              <div className="border-b border-white/10 py-3">
                <p className="pb-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">Your workspace</p>
                <div className="grid grid-cols-2 gap-1">
                  {APP_LINKS.map(([h, l]) => <Link key={h} href={h} className="rounded-lg px-2 py-2 hover:bg-white/[0.05]">{l}</Link>)}
                  {me?.admin && <Link href="/admin" className="rounded-lg px-2 py-2 hover:bg-white/[0.05]">Admin</Link>}
                </div>
              </div>
            )}
            {MENUS.map((m) => (
              <div key={m.label} className="border-b border-white/10 py-3">
                <p className="pb-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">{m.label}</p>
                <div className="grid grid-cols-2 gap-1">
                  {m.links.map((l) => <Link key={l.href} href={l.href} className="rounded-lg px-2 py-2 hover:bg-white/[0.05]">{l.label}</Link>)}
                  {m.all && <Link href={m.all[0]} className="rounded-lg px-2 py-2 text-cyan hover:bg-white/[0.05]">{m.all[1]}</Link>}
                </div>
              </div>
            ))}
            <div className="flex flex-wrap gap-1 py-3">
              {TOP_LINKS.map((l) => <Link key={l.href} href={l.href} className="rounded-lg px-2 py-2 hover:bg-white/[0.05]">{l.label}</Link>)}
            </div>
            {session ? (
              <button onClick={signOut} className="mt-2 w-full rounded-full border border-white/15 py-2.5">Sign out</button>
            ) : (
              <Link href="/login" className="mt-2 block w-full rounded-full border border-white/15 py-2.5 text-center">Sign in</Link>
            )}
          </div>
        )}
      </header>
    </>
  );
}
