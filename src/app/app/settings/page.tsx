"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useMe } from "@/components/Header";
import { AccountAvatar, accountName, signOut } from "@/components/AccountMenu";
import { openBilling } from "@/components/PlanButton";
import { isPaidPlan } from "@/lib/plan";
import { authFetch } from "@/lib/hooks/useSession";
import { ago } from "@/components/format";
import { SITE_URL } from "@/lib/site";

type App = { client_id: string; name: string; connected_at: string; last_used_at: string | null };
type Key = { id: string; name: string; prefix: string; created_at: string; last_used_at: string | null };

export default function Settings() {
  const { session, ready, me } = useMe();
  const [billingError, setBillingError] = useState("");
  const [openingBilling, setOpeningBilling] = useState(false);
  const [keys, setKeys] = useState<Key[]>([]);
  const [name, setName] = useState("");
  const [secret, setSecret] = useState("");
  const [err, setErr] = useState("");
  const [apps, setApps] = useState<App[]>([]);
  const load = useCallback((t: string) => {
    authFetch(t, "/api/keys").then(async (r) => setKeys((await r.json()).keys ?? []));
    authFetch(t, "/api/oauth/connections").then(async (r) => setApps((await r.json()).apps ?? []));
  }, []);
  useEffect(() => {
    if (ready && !session) location.href = "/login?next=/app/settings";
    if (session) load(session.access_token);
  }, [session, ready, load]);
  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (!session) return;
    setErr("");
    const r = await authFetch(session.access_token, "/api/keys", { method: "POST", body: JSON.stringify({ name }) });
    const j = await r.json();
    if (!r.ok) return setErr(j.error);
    setSecret(j.secret); setName(""); load(session.access_token);
  }
  async function revoke(id: string) {
    if (!session || !confirm("Revoke this key? Apps using it stop working immediately.")) return;
    await removeAccess(session.access_token, `/api/keys?id=${id}`, "Could not revoke the key. Try again.");
  }
  async function disconnect(id: string) {
    if (!session || !confirm("Disconnect this app? It loses access to your ViralOwl account.")) return;
    await removeAccess(session.access_token, `/api/oauth/connections?client_id=${encodeURIComponent(id)}`, "Could not disconnect the app. Try again.");
  }
  async function removeAccess(token: string, url: string, message: string) {
    setErr("");
    try {
      const r = await authFetch(token, url, { method: "DELETE" });
      if (!r.ok) throw new Error(message);
      load(token);
    } catch {
      setErr(message);
    }
  }
  async function manageBilling(token: string) {
    setOpeningBilling(true);
    setBillingError("");
    try {
      setBillingError(await openBilling(token) ?? "");
    } catch {
      setBillingError("Unable to open billing. Please try again.");
    } finally {
      setOpeningBilling(false);
    }
  }

  if (!session) return <main className="mx-auto max-w-5xl p-6 text-sm text-zinc-500">Loading settings...</main>;

  const user = session.user;
  const paid = isPaidPlan(me?.plan);
  const date = (value: string) => new Date(value).toLocaleDateString("en-US", { dateStyle: "medium", timeZone: "UTC" });
  const sections = [["account", "Account"], ["plan", "Plan & Usage"], ["integrations", "Integrations"], ["help", "Help & Privacy"]];
  const panel = "scroll-mt-24 rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-6";
  const action = "inline-flex rounded-full border border-white/15 px-4 py-2 text-sm font-medium hover:border-cyan/60";
  return (
    <main className="mx-auto max-w-5xl px-4 py-6 md:px-8 md:py-10">
      <h1 className="font-display text-[clamp(1.6rem,3vw,2.2rem)] font-bold tracking-tight">Settings</h1>
      <nav aria-label="Settings sections" className="my-5 flex flex-wrap gap-2">
        {sections.map(([id, label]) => <a className={action} key={id} href={`#${id}`}>{label}</a>)}
      </nav>
      <div className="space-y-4">
        <section id="account" className={panel} aria-labelledby="account-title">
          <h2 id="account-title" className="text-lg font-semibold">Account</h2>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <AccountAvatar user={user} />
            <div className="min-w-0 flex-1 break-words">
              <p className="font-medium">{accountName(user)}</p>
              {user.email && accountName(user) !== user.email && <p className="text-sm text-zinc-500">{user.email}</p>}
              <p className="text-xs text-zinc-500">{user.app_metadata.provider === "google" ? "Signed in with Google" : "Signed in with email"}</p>
            </div>
            <button type="button" onClick={signOut} className={action}>Sign out</button>
          </div>
        </section>

        <section id="plan" className={panel} aria-labelledby="plan-title">
          <h2 id="plan-title" className="text-lg font-semibold">Plan &amp; Usage</h2>
          <p className="mt-2 text-sm capitalize">{me ? (paid ? `${me.plan} / ${me.billing_interval === "year" ? "Yearly" : "Monthly"}` : "Free trial") : "Loading plan..."}</p>
          <dl className="my-4 grid grid-cols-2 gap-4">
            <div><dt className="text-sm text-zinc-500">Searches left</dt><dd className="text-2xl font-bold">{me?.search_credits ?? "?"}</dd></div>
            <div><dt className="text-sm text-zinc-500">AI teardowns left</dt><dd className="text-2xl font-bold">{me?.teardown_credits ?? "?"}</dd></div>
          </dl>
          {me?.credits_refresh_at && <p className="mb-2 text-sm text-zinc-500">Credits refresh {date(me.credits_refresh_at)}</p>}
          {me?.plan_renews_at && <p className="mb-4 text-sm text-zinc-500">{me.plan_cancels ? "Access ends" : "Renews"} {date(me.plan_renews_at)}</p>}
          {me?.has_billing ? <button type="button" className={action} disabled={openingBilling} onClick={() => manageBilling(session.access_token)}>{openingBilling ? "Opening billing..." : "Manage billing"}</button> : me && <Link className={action} href="/pricing">View plans</Link>}
          {billingError && <p role="alert" className="mt-2 text-sm text-red-400">{billingError}</p>}
        </section>

        <section id="integrations" className={panel} aria-labelledby="integrations-title">
          <h2 id="integrations-title" className="text-lg font-semibold">Integrations</h2>
          <div className="my-4 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
            <p className="text-sm text-zinc-500">Manage Shopify products you track in ViralOwl.</p>
            <Link className={action} href="/app/tracker">Product Tracker</Link>
          </div>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
            <p className="text-sm text-zinc-500">Earn 30% recurring by referring customers.</p>
            <Link className={action} href="/app/affiliate">Affiliate program</Link>
          </div>
          <h3 className="font-semibold">API &amp; MCP keys</h3>
          <p className="mt-1 text-sm text-zinc-500">Use ViralOwl from Claude, ChatGPT, Cursor or your own scripts. Calls use the same credits as the app. <Link href="/developers" className="text-cyan underline">Read the docs</Link></p>
          <form onSubmit={create} className="mt-4 flex flex-wrap gap-2">
            <label htmlFor="key-name" className="sr-only">Key name</label>
            <input id="key-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Key name, e.g. Claude Desktop" className="min-w-64 flex-1 rounded-md border border-zinc-300 px-3 py-2" />
            <button className="rounded-md btn-grad px-5 py-2 font-medium">Create key</button>
          </form>
          {err && <p role="alert" className="mt-2 text-sm text-red-400">{err}</p>}
          {secret && (
            <div role="status" className="mt-4 rounded-xl border border-cyan/40 bg-cyan/5 p-4 text-sm">
              <p className="font-medium">Copy your key now. It will not be shown again.</p>
              <div className="mt-2 flex gap-2">
                <input readOnly aria-label="New API key" value={secret} onFocus={(e) => e.target.select()} className="flex-1 rounded border px-2 py-1.5 font-mono text-xs" />
                <button onClick={() => navigator.clipboard.writeText(secret)} className="rounded border px-3 text-xs">Copy</button>
              </div>
            </div>
          )}
          <ul className="mt-6 divide-y divide-white/10 rounded-xl border border-white/10">
            {keys.map((k) => (
              <li key={k.id} className="flex flex-wrap items-center gap-2 px-4 py-3 text-sm">
                <span className="font-medium">{k.name}</span>
                <code className="text-xs text-zinc-500">{k.prefix}…</code>
                <span className="text-xs text-zinc-500">created {ago(k.created_at)} · {k.last_used_at ? `used ${ago(k.last_used_at)}` : "never used"}</span>
                <button onClick={() => revoke(k.id)} className="ml-auto text-xs text-red-400">Revoke</button>
              </li>
            ))}
            {keys.length === 0 && <li className="px-4 py-3 text-sm text-zinc-500">No keys yet.</li>}
          </ul>

          <h3 className="mt-8 font-semibold">Connected apps</h3>
          <p className="mt-1 text-sm text-zinc-500">ChatGPT and Claude connect with one click (OAuth), no key needed. Add <code className="text-cyan">{SITE_URL}/api/mcp</code> as a connector and approve the sign-in.</p>
          <ul className="mt-4 divide-y divide-white/10 rounded-xl border border-white/10">
            {apps.map((a) => (
              <li key={a.client_id} className="flex flex-wrap items-center gap-2 px-4 py-3 text-sm">
                <span className="font-medium">{a.name}</span>
                <span className="text-xs text-zinc-500">connected {ago(a.connected_at)} · {a.last_used_at ? `used ${ago(a.last_used_at)}` : "never used"}</span>
                <button onClick={() => disconnect(a.client_id)} className="ml-auto text-xs text-red-400">Disconnect</button>
              </li>
            ))}
            {apps.length === 0 && <li className="px-4 py-3 text-sm text-zinc-500">No connected apps yet.</li>}
          </ul>
        </section>

        <section id="help" className={panel} aria-labelledby="help-title">
          <h2 id="help-title" className="text-lg font-semibold">Help &amp; Privacy</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link className={action} href="/guides">Guides</Link>
            <Link className={action} href="/support">Support</Link>
            <Link className={action} href="/privacy">Privacy Policy</Link>
            <Link className={action} href="/terms">Terms of Service</Link>
          </div>
        </section>
      </div>
    </main>
  );
}
