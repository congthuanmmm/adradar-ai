import { CORS, oauthJson, originOf, protectedResourceMetadata } from "@/lib/oauth";

export const GET = (req: Request) => oauthJson(protectedResourceMetadata(originOf(req)));
export const OPTIONS = () => new Response(null, { status: 204, headers: CORS });
