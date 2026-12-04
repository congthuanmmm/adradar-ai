"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase/client";

export function accountName(user: User) {
  const name = user.user_metadata.full_name ?? user.user_metadata.name;
  return typeof name === "string" && name.trim() ? name.trim() : user.email ?? "Account";
}

export function AccountAvatar({ user }: { user: User }) {
  const [failedUrl, setFailedUrl] = useState("");
  const photo = user.user_metadata.avatar_url ?? user.user_metadata.picture;
  const url = typeof photo === "string" && /^https:\/\/(?:[\w-]+\.)?(?:googleusercontent\.com|ggpht\.com)\//i.test(photo) ? photo : "";
  return (
    <span aria-hidden className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-full border border-white/15 bg-violet/20 font-semibold">
      {url && url !== failedUrl ? (
        // Google supplies a small, already optimized avatar.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" width={36} height={36} referrerPolicy="no-referrer" className="size-full object-cover" onError={() => setFailedUrl(url)} />
      ) : Array.from(accountName(user))[0]?.toUpperCase()}
    </span>
  );
}

export function signOut() {
  return supabase.auth.signOut().then(() => (location.href = "/"));
}

export default function AccountMenu({ user, sidebar = false }: { user: User; sidebar?: boolean }) {
  const pathname = usePathname();
  const container = useRef<HTMLDetailsElement>(null);
  const trigger = useRef<HTMLElement>(null);
  const close = () => container.current?.removeAttribute("open");
  useEffect(() => {
    function outside(event: MouseEvent) {
      if (!container.current?.contains(event.target as Node)) close();
    }
    document.addEventListener("click", outside);
    return () => document.removeEventListener("click", outside);
  }, []);
  useEffect(() => close(), [pathname]);

  const item = "block w-full rounded-lg px-3 py-2 text-left hover:bg-white/10 focus-visible:bg-white/10";
  return (
    <details ref={container} className="relative" onKeyDown={(event) => {
      if (event.key === "Escape" && container.current?.open) {
        event.stopPropagation();
        close();
        trigger.current?.focus();
      }
    }}>
      <summary ref={trigger} aria-label="Account menu" className="flex cursor-pointer list-none items-center gap-2 rounded-lg [&::-webkit-details-marker]:hidden">
        <AccountAvatar user={user} />
        {sidebar && <span className="truncate" title={user.email}>{accountName(user)}</span>}
      </summary>
      <div className={`absolute z-40 min-w-44 rounded-xl border border-white/15 bg-[#12121e] p-1 text-sm shadow-xl ${sidebar ? "bottom-full left-0 mb-2 w-full" : "right-0 top-full mt-2"}`}>
        {!sidebar && <Link href="/app" onClick={close} className={item}>Dashboard</Link>}
        <Link href="/app/settings" onClick={close} className={item}>Settings</Link>
        <button type="button" onClick={signOut} className={item}>Sign out</button>
      </div>
    </details>
  );
}
