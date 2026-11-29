"use client";

import { useState } from "react";

export default function ContactForm() {
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [err, setErr] = useState("");
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErr("");
    setState("sending");
    const body = Object.fromEntries(new FormData(e.currentTarget));
    const r = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return setErr(j.error ?? "Something went wrong"), setState("idle");
    setState("sent");
  };
  if (state === "sent")
    return <p role="status" className="rounded-2xl border border-cyan/30 bg-cyan/10 p-6 text-ink">Thanks. Your message is in and we will get back to you by email.</p>;
  const field = "w-full rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-ink placeholder:text-zinc-500 focus:border-cyan/60 focus:outline-none";
  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm">Name<input name="name" autoComplete="name" className={`${field} mt-1`} /></label>
        <label className="block text-sm">Email<input name="email" type="email" required autoComplete="email" className={`${field} mt-1`} /></label>
      </div>
      <label className="block text-sm">
        Topic
        <select name="topic" className={`${field} mt-1`} defaultValue="General">
          {["General", "Sales", "Bug report", "Data request", "Partnership"].map((t) => <option key={t} className="bg-paper">{t}</option>)}
        </select>
      </label>
      <label className="block text-sm">Message<textarea name="message" required minLength={10} rows={5} className={`${field} mt-1`} /></label>
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
      {err && <p role="alert" className="text-sm text-magenta">{err}</p>}
      <button disabled={state === "sending"} className="btn-grad rounded-full px-6 py-3 font-semibold disabled:opacity-60">{state === "sending" ? "Sending…" : "Send message"}</button>
    </form>
  );
}
