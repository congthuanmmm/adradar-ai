import { CORS, authServerMetadata, oauthJson, originOf } from "@/lib/oauth";

export const GET = (req: Request) => oauthJson(authServerMetadata(originOf(req)));
export const OPTIONS = () => new Response(null, { status: 204, headers: CORS });
