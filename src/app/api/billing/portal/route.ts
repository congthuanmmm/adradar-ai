import { getUser, json } from "@/lib/auth";
import { polar } from "@/lib/billing";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const user = await getUser(req);
  if (!user || user.viaKey) return json({ error: "Sign in first" }, 401);
  try {
    const s = await polar<{ customer_portal_url: string }>("/v1/customer-sessions/", {
      external_customer_id: user.id,
      return_url: `${new URL(req.url).origin}/app`,
    });
    return json({ url: s.customer_portal_url });
  } catch {
    return json({ error: "No billing account found for this login yet." }, 404);
  }
}
