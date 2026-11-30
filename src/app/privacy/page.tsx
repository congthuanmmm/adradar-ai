import { APP_NAME } from "@/lib/site";

export const metadata = { title: "Privacy Policy", description: "What data ViralOwl stores, which processors it uses, and how to delete your account.", alternates: { canonical: "/privacy" } };

export default function Privacy() {
  return (
    <main className="prose mx-auto max-w-3xl px-4 py-12 text-sm">
      <h1 className="text-2xl font-bold">Privacy Policy</h1>
      <p className="mt-4">{APP_NAME} stores your email address, the searches you run, saved swipe boards, teardowns and briefs so the service can work. We use Supabase (database and authentication), Vercel (hosting), Cloudflare R2 (media backup), Google Gemini (AI analysis) and third-party data providers to fetch publicly available ads and videos.</p>
      <p className="mt-3">We do not sell personal data. You can request deletion of your account and data at any time by contacting support. Search queries may be cached and shared anonymously across users to reduce cost.</p>
    </main>
  );
}
