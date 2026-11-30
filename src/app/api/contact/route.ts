import { json } from "@/lib/auth";
import { ipHash } from "@/lib/ip";
import { supabaseAdmin } from "@/lib/supabase/admin";

const TOPICS = ["General", "Sales", "Bug report", "Data request", "Partnership"];

export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  if (b.website) return json({ ok: true });
  const email = String(b.email ?? "").trim().slice(0, 200);
  const message = String(b.message ?? "").trim().slice(0, 4000);
  const topic = TOPICS.includes(b.topic) ? b.topic : "General";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "Enter a valid email" }, 400);
  if (message.length < 10) return json({ error: "Tell us a bit more (10+ characters)" }, 400);
  const ip = ipHash(req);
  const since = new Date(Date.now() - 86400_000).toISOString();
  const { count } = await supabaseAdmin.from("contact_messages").select("id", { count: "exact", head: true }).eq("ip_hash", ip).gte("created_at", since);
  if ((count ?? 0) >= 5) return json({ error: "Too many messages today. Please try again tomorrow." }, 429);
  const { error } = await supabaseAdmin.from("contact_messages").insert({ name: String(b.name ?? "").trim().slice(0, 100) || null, email, topic, message, ip_hash: ip });
  if (error) return json({ error: "Could not send. Please try again." }, 500);
  return json({ ok: true });
}
