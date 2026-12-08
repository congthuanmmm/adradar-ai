import Link from "next/link";
import { APP_NAME } from "@/lib/site";
import { OwlMark } from "@/components/Logo";
import { FREE_TOOLS } from "@/lib/freeTools";
import { PRODUCT_LINKS, SOLUTION_LINKS } from "@/lib/nav";

const COLUMNS: [string, [string, string][]][] = [
  ["Product", [...PRODUCT_LINKS.map((l) => [l.href, l.label] as [string, string]), ["/pricing", "Pricing"]]],
  ["Solutions", SOLUTION_LINKS.map((l) => [l.href, l.label] as [string, string])],
  ["Free Tools", [...FREE_TOOLS.map((t) => [`/free-tools/${t.slug}`, t.name] as [string, string]), ["/free-tools", "All free tools"]]],
  ["Resources", [["/resources", "All resources"], ["/guides", "Guides"], ["/trends", "Viral video trends"], ["/answers", "Answers"], ["/glossary", "Glossary"], ["/compare", "Compare tools"], ["/support", "Support & FAQ"], ["/support#contact", "Contact us"], ["/developers", "API & MCP"], ["/privacy", "Privacy Policy"], ["/terms", "Terms of Service"]]],
  ["Company", [["/about", "About"], ["/contact", "Contact"], ["/affiliates", "Affiliates"], ["/security", "Security"], ["/status", "Status"], ["/subprocessors", "Subprocessors"], ["/dpa", "DPA"], ["/refund-policy", "Refund policy"]]],
];

export default function Footer() {
  return (
    <footer className="border-t border-white/10 bg-[rgba(7,7,12,0.6)] backdrop-blur">
      <div className="mx-auto max-w-7xl px-4 pb-8 pt-16">
        <div className="grid grid-cols-2 gap-10 md:grid-cols-3 lg:grid-cols-[1.3fr_1fr_1fr_1.1fr_1fr_1fr]">
          <div className="col-span-2 md:col-span-3 lg:col-span-1">
            <Link href="/" className="flex items-center gap-2 font-display text-xl font-bold">
              <OwlMark size={26} />
              {APP_NAME}
            </Link>
            <p className="mt-4 max-w-xs text-sm text-zinc-600">Running Meta ads and viral TikTok and Shorts, torn down by AI into briefs your creators can shoot.</p>
          </div>
          {COLUMNS.map(([title, links]) => (
            <div key={title}>
              <h2 className="font-display text-base font-semibold tracking-normal">{title}</h2>
              <ul className="mt-4 space-y-3 text-sm">
                {links.map(([href, label]) => (
                  <li key={href}>
                    <Link href={href} className="text-zinc-600 transition-colors duration-150 hover:text-cyan">{label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-14 flex flex-col gap-6 border-t border-white/10 pt-8 md:flex-row md:items-center">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-zinc-500">
            <span>© {new Date().getFullYear()} {APP_NAME}</span>
            <Link href="/terms" className="transition-colors duration-150 hover:text-ink">Terms of Service</Link>
            <Link href="/privacy" className="transition-colors duration-150 hover:text-ink">Privacy Policy</Link>
          </div>
          <div className="flex gap-3 md:ml-auto">
            <Link href="/app" className="btn-grad rounded-full px-5 py-2.5 text-sm font-semibold">Open dashboard</Link>
            <Link href="/pricing" className="rounded-full border border-white/15 px-5 py-2.5 text-sm font-semibold transition-colors duration-150 hover:border-cyan/60 hover:text-cyan">View pricing →</Link>
          </div>
        </div>
      </div>
      <div aria-hidden className="pointer-events-none select-none overflow-hidden">
        <p className="footer-mark mx-auto max-w-7xl px-4 text-center font-display text-[clamp(4.5rem,19vw,17rem)] font-bold uppercase leading-[0.78] tracking-[-0.04em]">{APP_NAME}</p>
      </div>
    </footer>
  );
}
