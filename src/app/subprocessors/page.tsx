import Link from "next/link";
import Header from "@/components/Header";
import DataTable from "@/components/marketing/DataTable";
import { LEGAL, LEGAL_UPDATED } from "@/lib/site";
import { SUBPROCESSORS } from "@/lib/subprocessors";
import { ogImage } from "@/lib/seo";

const title = "Subprocessors";
const description = "The third-party services that process data for ViralOwl, what each one does, what data it receives and where it is located.";
export const metadata = { title, description, alternates: { canonical: "/subprocessors" }, openGraph: { title, description, url: "/subprocessors", images: [ogImage(title)] } };

export default function Subprocessors() {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-6xl px-4 py-14">
        <p className="eyebrow text-cyan">Trust</p>
        <h1 className="mt-4 text-[clamp(2.2rem,5vw,3.6rem)] font-bold leading-[1.02] text-ink">{title}</h1>
        <p className="mt-4 text-sm text-zinc-500">Last updated: <time dateTime={LEGAL_UPDATED}>December 1, 2026</time></p>
        <p className="mt-5 max-w-3xl text-lg text-zinc-600">{LEGAL.entity} uses these providers to host the Service, store data, collect public ads and videos, and run AI analysis. Data providers and AI providers do not receive your email address or password.</p>
        <DataTable
          head={["Provider", "Purpose", "Data processed", "Location"]}
          rows={SUBPROCESSORS.map((s) => [
            <a key="n" href={s.url} target="_blank" rel="noopener noreferrer" className="hover:underline">{s.name}<span className="block text-xs font-normal text-zinc-500">{s.entity}</span></a>,
            s.purpose, s.data, s.location,
          ])}
        />
        <div className="mt-10 max-w-3xl space-y-3 text-zinc-600">
          <p>Location is where the provider processes our data, or the provider&apos;s home country where it does not publish a region. Our database runs in the AWS us-east-1 region and media storage in Eastern North America.</p>
          <p>We will update this page before adding a new subprocessor that processes personal data, including a payment provider when paid plans launch. Questions: <a href={`mailto:${LEGAL.email}`} className="text-cyan hover:underline">{LEGAL.email}</a>. See also the <Link href="/privacy#sharing" className="text-cyan hover:underline">Privacy Policy</Link> and <Link href="/security" className="text-cyan hover:underline">Security</Link>.</p>
        </div>
      </main>
    </>
  );
}
