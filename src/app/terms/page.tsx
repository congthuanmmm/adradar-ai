import { APP_NAME } from "@/lib/site";

export const metadata = { title: "Terms of Service", description: "The terms for using ViralOwl, its free tools, REST API and MCP server.", alternates: { canonical: "/terms" } };

export default function Terms() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-12 text-sm">
      <h1 className="text-2xl font-bold">Terms of Service</h1>
      <p className="mt-4">{APP_NAME} shows publicly available ads and videos for research and inspiration. All third-party content belongs to its owners. Do not re-upload, resell or claim ownership of third-party creatives. Generated briefs are suggestions; you are responsible for the claims in your own ads and for complying with platform advertising policies.</p>
      <p className="mt-3">Metrics such as days running or views are signals, not guarantees of performance. Spend, revenue and ROAS of other advertisers are not available. Content owners can request removal of saved media by contacting support.</p>
      <p className="mt-3">Credits are consumed per search and per teardown. Fair-use limits apply. The service is provided as-is.</p>
    </main>
  );
}
