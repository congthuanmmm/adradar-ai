import type { FlatData, Item } from "@/lib/types";

const cell = (v: unknown) => {
  const s = v == null ? "" : String(v);
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

const COLS = ["platform", "title", "page_or_creator", "days_running", "variants", "views", "likes", "comments", "published_or_started", "landing_url", "source_url", "tags", "note", "saved_at"];

export function boardCsv(rows: { tags: string[] | null; note?: string | null; created_at: string; items: unknown }[]) {
  const lines = rows.map((r) => {
    const it = r.items as Item;
    const d = (it?.data ?? {}) as FlatData;
    return [
      it?.platform, d.title || d.body, d.pageName ?? d.creator, d.daysRunning, d.variantCount, d.views, d.likes, d.comments,
      d.startDate ?? d.publishedAt, d.linkUrl, d.libraryUrl ?? d.url, (r.tags ?? []).join("; "), r.note, r.created_at,
    ].map(cell).join(",");
  });
  return "\uFEFF" + [COLS.join(","), ...lines].join("\r\n");
}
