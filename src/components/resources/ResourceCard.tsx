import Image from "next/image";
import Link from "next/link";
import type { Resource } from "@/lib/resources";

export default function ResourceCard({ r, large = false }: { r: Resource; large?: boolean }) {
  return (
    <Link href={r.href} className={`group flex overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] transition-colors duration-150 hover:border-cyan/50 ${large ? "flex-col md:flex-row" : "flex-col"}`}>
      <div className={`relative shrink-0 overflow-hidden bg-gradient-to-br from-cyan/20 via-violet/20 to-transparent ${large ? "aspect-[16/9] md:aspect-auto md:w-3/5" : "aspect-[16/9]"}`}>
        {r.cover ? (
          <Image src={r.cover.src} alt={r.cover.alt} fill sizes={large ? "(max-width: 768px) 100vw, 640px" : "(max-width: 640px) 100vw, 360px"} className="object-cover transition-transform duration-300 group-hover:scale-[1.03]" />
        ) : (
          <span aria-hidden className="absolute inset-0 flex items-center justify-center font-display text-4xl font-bold text-white/15">{r.type}</span>
        )}
      </div>
      <div className={`flex flex-1 flex-col p-5 ${large ? "md:p-8" : ""}`}>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-cyan">
          {r.type} <span className="text-zinc-500">· {r.minutes} min read</span>
        </p>
        <h3 className={`mt-2 font-semibold text-ink group-hover:text-cyan ${large ? "text-2xl md:text-3xl" : "text-lg leading-snug"}`}>{r.title}</h3>
        <p className={`mt-2 text-sm text-zinc-600 ${large ? "md:text-base" : "line-clamp-3"}`}>{r.desc}</p>
      </div>
    </Link>
  );
}
