"use client";

import { useEffect } from "react";

const COOKIE = "vo_ref";
const DAYS = 60;

/** Stores ?ref=CODE for 60 days (last click wins) and counts the click once per browser session. */
export default function RefCapture() {
  useEffect(() => {
    const code = new URLSearchParams(location.search).get("ref")?.trim().toLowerCase();
    if (!code || !/^[a-z0-9][a-z0-9-]{1,31}$/.test(code)) return;
    document.cookie = `${COOKIE}=${encodeURIComponent(code)}; Max-Age=${DAYS * 86400}; Path=/; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`;
    try {
      if (sessionStorage.getItem(`ref:${code}`)) return;
      sessionStorage.setItem(`ref:${code}`, "1");
    } catch {}
    void fetch("/api/affiliate/click", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }), keepalive: true }).catch(() => {});
  }, []);
  return null;
}
