import { useMemo } from "react";
import { CalendarDays, FileDown, AlertTriangle } from "lucide-react";
import { useSeatify } from "@/store/useSeatify";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { generateDatesheet } from "@/lib/datesheet";
import { exportDatesheetPDF } from "@/lib/pdfExport";

export default function DatesheetPage() {
  const { exams } = useSeatify();
  const { rows, conflicts } = useMemo(() => generateDatesheet(exams), [exams]);

  const grouped = useMemo(() => {
    const m = new Map<string, typeof rows>();
    for (const r of rows) {
      if (!m.has(r.date)) m.set(r.date, []);
      m.get(r.date)!.push(r);
    }
    return Array.from(m.entries());
  }, [rows]);

  return (
    <>
      <PageHeader
        title="Datesheet"
        subtitle="Auto-generated, sorted by date and time. Conflicts surfaced inline."
        icon={<CalendarDays className="w-6 h-6" />}
        actions={
          <Button onClick={() => exportDatesheetPDF(rows)} disabled={!rows.length}>
            <FileDown className="w-4 h-4 mr-2" /> Export PDF
          </Button>
        }
      />

      <div className="container py-6 lg:py-8 space-y-5">
        {conflicts.length > 0 && (
          <div className="rounded-xl border border-destructive/40 dark:border-destructive/60 bg-destructive/5 dark:bg-destructive/10 p-4 flex gap-3">
            <AlertTriangle className="w-5 h-5 text-destructive dark:text-red-400 shrink-0 mt-0.5" />
            <div className="text-sm text-destructive dark:text-red-300">
              <strong>{conflicts.length} scheduling conflict{conflicts.length === 1 ? "" : "s"}</strong> — students in the same semester/branch are scheduled twice in the same slot.
            </div>
          </div>
        )}

        {grouped.length === 0 && (
          <div className="card-elevated p-10 text-center text-muted-foreground dark:text-slate-400">
            No exams scheduled yet.
          </div>
        )}

        {grouped.map(([date, items]) => (
          <div key={date} className="card-elevated overflow-hidden">
            <div className="px-5 py-3 bg-gradient-to-r from-amber-400 to-orange-500 dark:from-amber-900 dark:to-orange-900 text-accent-foreground dark:text-amber-100 font-display font-bold flex items-center justify-between">
              <span>{date}</span>
              <span className="text-xs font-medium opacity-80">{items.length} exam{items.length === 1 ? "" : "s"}</span>
            </div>
            <div className="overflow-x-auto scrollbar-thin">
              <table className="w-full text-sm">
                <thead className="bg-muted/40 dark:bg-slate-700/40 text-xs uppercase tracking-wider text-muted-foreground dark:text-slate-300">
                  <tr>
                    <th className="text-left px-4 py-3">Time</th>
                    <th className="text-left px-4 py-3">Sem</th>
                    <th className="text-left px-4 py-3">Branch</th>
                    <th className="text-left px-4 py-3">Code</th>
                    <th className="text-left px-4 py-3">Course</th>
                    <th className="text-left px-4 py-3 hidden sm:table-cell">Program</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((r, i) => (
                    <tr key={i} className="border-t border-slate-200 dark:border-slate-700 hover:bg-muted/30 dark:hover:bg-slate-800/40 transition">
                      <td className="px-4 py-3 whitespace-nowrap">{r.time}</td>
                      <td className="px-4 py-3"><span className="px-2 py-0.5 rounded-md bg-primary/10 dark:bg-primary/20 text-primary dark:text-amber-300 text-xs font-semibold">SEM {r.semester}</span></td>
                      <td className="px-4 py-3">{r.branch}</td>
                      <td className="px-4 py-3 font-mono text-xs">{r.courseCode}</td>
                      <td className="px-4 py-3 font-medium">{r.courseTitle}</td>
                      <td className="px-4 py-3 hidden sm:table-cell text-muted-foreground dark:text-slate-400">{r.program}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
