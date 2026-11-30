import { getUser, json } from "@/lib/auth";
import { loadTrends } from "@/lib/trends";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const user = await getUser(req);
  return json(await loadTrends(!!user));
}
