import "server-only";
import { createHash } from "node:crypto";

export function ipHash(req: Request) {
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || req.headers.get("x-real-ip") || "unknown";
  return createHash("sha256").update(`${ip}:${process.env.SUPABASE_SERVICE_ROLE_KEY}`).digest("hex");
}
