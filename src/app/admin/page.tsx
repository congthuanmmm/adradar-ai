"use client";

import { useEffect, useState } from "react";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import { authFetch, useSession } from "@/lib/hooks/useSession";

type Data = {
  users: { email: string; created_at: string; search_credits: number; teardown_credits: number; searches_total: number; teardowns_total: number }[];
  spend: { day: string; provider: string; usd: number; units: number; calls: number }[];
  searches: { query: string; country: string; cached: boolean; cost_usd: number; created_at: string }[];
  contacts: { name: string | null; email: string; topic: string; message: string; created_at: string }[];
  fallback: { day: string; ratio: number; tripped: boolean } | null;
  providerErrors: { at: string; platform: string; error: string }[];
  cacheHitRate: number; scrapecreatorsRemaining: number | null; dailyCapUsd: number; r2Bytes: number | null; r2VideoCapBytes: number;
};

export default function Admin() {
  const { session, ready } = useSession();
  const [data, setData] = useState<Data | null>(null);
  const [denied, setDenied] = useState(false);
  useEffect(() => {
    if (ready && !session) setDenied(true);
    if (session) authFetch(session.access_token, "/api/admin").then(async (r) => (r.ok ? setData(await r.json()) : setDenied(true)));
  }, [session, ready]);
  if (denied) notFound();
  if (!data) return null;
  const today = new Date().toISOString().slice(0, 10);
  const todayUsd = data.spend.filter((s) => s.day === today).reduce((a, s) => a + Number(s.usd), 0);
  const Card = ({ l, v }: { l: string; v: string }) => <div className="rounded-lg border bg-surface p-3"><div className="text-xs text-zinc-500">{l}</div><div className="text-xl font-semibold">{v}</div></div>;
  return (
    <>
      <Header />
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 text-sm">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-6">
          <Card l="Users" v={String(data.users.length)} />
          <Card l="Spend today" v={`$${todayUsd.toFixed(3)} / $${data.dailyCapUsd}`} />
          <Card l="Cache hit rate (last 100)" v={`${Math.round(data.cacheHitRate * 100)}%`} />
          <Card l="ScrapeCreators credits left" v={String(data.scrapecreatorsRemaining ?? "—")} />
          <Card l="Searches (last 100)" v={String(data.searches.length)} />
          <Card l="R2 storage / video cap" v={data.r2Bytes === null ? "—" : `${(data.r2Bytes / 1024 ** 3).toFixed(2)} / ${(data.r2VideoCapBytes / 1024 ** 3).toFixed(0)} GB`} />
        </div>
        <section><h2 className="mb-2 font-semibold">API spend (14 days)</h2>
          <div className="overflow-x-auto"><table className="w-full bg-surface text-left"><thead><tr className="text-zinc-500"><th>Day</th><th>Provider</th><th>USD</th><th>Units</th><th>Calls</th></tr></thead>
            <tbody>{data.spend.map((s) => <tr key={s.day + s.provider} className="border-t"><td>{s.day}</td><td>{s.provider}</td><td>${Number(s.usd).toFixed(4)}</td><td>{s.units}</td><td>{s.calls}</td></tr>)}</tbody></table></div></section>
        <section><h2 className="mb-2 font-semibold">Recent searches</h2>
          <div className="overflow-x-auto"><table className="w-full bg-surface text-left"><thead><tr className="text-zinc-500"><th>Time</th><th>Query</th><th>Country</th><th>Cached</th><th>Cost</th></tr></thead>
            <tbody>{data.searches.map((s, i) => <tr key={i} className="border-t"><td>{new Date(s.created_at).toLocaleString()}</td><td>{s.query}</td><td>{s.country}</td><td>{s.cached ? "yes" : ""}</td><td>${Number(s.cost_usd).toFixed(4)}</td></tr>)}</tbody></table></div></section>
        {data.fallback?.tripped && <p role="alert" className="rounded-lg border border-magenta/40 bg-magenta/10 p-3">Apify TikTok fallback used in {Math.round(data.fallback.ratio * 100)}% of searches on {data.fallback.day}. The Apify fallback is paused until tomorrow; TikTok uses ScrapeCreators only.</p>}
        <section><h2 className="mb-2 font-semibold">Provider errors (last 30)</h2>
          {data.providerErrors.length === 0 ? <p className="text-zinc-500">None.</p> : (
            <div className="overflow-x-auto"><table className="w-full bg-surface text-left"><thead><tr className="text-zinc-500"><th>Time</th><th>Source</th><th>Error</th></tr></thead>
              <tbody>{data.providerErrors.map((e, i) => <tr key={i} className="border-t"><td>{new Date(e.at).toLocaleString()}</td><td>{e.platform}</td><td>{e.error}</td></tr>)}</tbody></table></div>
          )}</section>
        <section><h2 className="mb-2 font-semibold">Contact messages</h2>
          <div className="overflow-x-auto"><table className="w-full bg-surface text-left"><thead><tr className="text-zinc-500"><th>Time</th><th>From</th><th>Topic</th><th>Message</th></tr></thead>
            <tbody>{data.contacts.map((c, i) => <tr key={i} className="border-t align-top"><td className="whitespace-nowrap">{new Date(c.created_at).toLocaleString()}</td><td><a href={`mailto:${c.email}`} className="text-cyan">{c.name ? `${c.name} · ` : ""}{c.email}</a></td><td>{c.topic}</td><td className="max-w-md whitespace-pre-wrap">{c.message}</td></tr>)}</tbody></table>
            {data.contacts.length === 0 && <p className="p-2 text-zinc-500">No messages yet.</p>}</div></section>
        <section><h2 className="mb-2 font-semibold">Users</h2>
          <div className="overflow-x-auto"><table className="w-full bg-surface text-left"><thead><tr className="text-zinc-500"><th>Email</th><th>Joined</th><th>Search credits</th><th>Teardown credits</th><th>Searches</th><th>Teardowns</th></tr></thead>
            <tbody>{data.users.map((u) => <tr key={u.email} className="border-t"><td>{u.email}</td><td>{u.created_at.slice(0, 10)}</td><td>{u.search_credits}</td><td>{u.teardown_credits}</td><td>{u.searches_total}</td><td>{u.teardowns_total}</td></tr>)}</tbody></table></div></section>
      </main>
    </>
  );
}
