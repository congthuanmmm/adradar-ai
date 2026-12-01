/** Table on wide screens, stacked label/value cards below 640px so nothing scrolls sideways. */
export default function DataTable({ head, rows, mono = [] }: { head: string[]; rows: React.ReactNode[][]; mono?: number[] }) {
  return (
    <div className="mt-6 rounded-xl border border-white/10 [overflow-wrap:anywhere]">
      <table className="w-full text-left text-sm max-sm:block">
        <thead className="bg-white/[0.03] text-xs text-zinc-500 max-sm:hidden">
          <tr>{head.map((h) => <th key={h} scope="col" className="px-4 py-2 font-medium">{h}</th>)}</tr>
        </thead>
        <tbody className="max-sm:block">
          {rows.map((r, i) => (
            <tr key={i} className="border-t border-white/10 align-top first:border-t-0 sm:first:border-t max-sm:block max-sm:px-4 max-sm:py-3">
              {r.map((c, j) => (
                <td key={j} className={`px-4 py-2 max-sm:block max-sm:px-0 max-sm:py-0.5 ${mono.includes(j) ? "font-mono text-xs" : "text-zinc-600"} ${j === 0 ? "text-cyan max-sm:font-semibold" : ""}`}>
                  <span className="mr-2 text-xs text-zinc-500 sm:hidden">{head[j]}:</span>
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
