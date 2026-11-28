import { notFound } from "next/navigation";
import Link from "next/link";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { boardItems } from "@/lib/boards";
import type { FlatData } from "@/lib/types";
import { APP_NAME } from "@/lib/site";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false } };

export default async function SharePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { data: board } = await supabaseAdmin.from("boards").select("id, name").eq("share_slug", slug).maybeSingle();
  if (!board) notFound();
  const rows = await boardItems(board.id, false);
  return (
    <main className="mx-auto max-w-7xl px-4 py-8">
      <p className="text-xs text-zinc-500">Shared swipe board · <Link href="/" className="text-indigo-600">{APP_NAME}</Link></p>
      <h1 className="mb-6 text-2xl font-bold">{board.name}</h1>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {rows.map((r) => {
          const it = r.items as unknown as { platform: string; data: FlatData };
          const d = it.data;
          return (
            <a key={r.item_id} href={d.libraryUrl ?? d.url} target="_blank" rel="noreferrer" className="overflow-hidden rounded-lg border border-zinc-200 bg-white text-sm">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={r.thumbUrl ?? d.thumbnail} alt="" className="aspect-[9/12] w-full object-cover" referrerPolicy="no-referrer" />
              <div className="p-2"><p className="line-clamp-2">{d.title || d.body || d.pageName}</p>
                <div className="mt-1 flex flex-wrap gap-1">{r.tags.map((t: string) => <span key={t} className="rounded bg-zinc-100 px-1.5 text-xs">{t}</span>)}</div></div>
            </a>
          );
        })}
      </div>
      <p className="mt-8 text-xs text-zinc-400">Thumbnails link to the original public source. Content belongs to its respective owners.</p>
    </main>
  );
}
