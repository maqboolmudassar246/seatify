import { FileDown, Download, FileText, Grid3x3 } from "lucide-react";
import { useSeatify } from "@/store/useSeatify";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { exportDatesheetPDF, exportSeatingPDF } from "@/lib/pdfExport";
import { generateDatesheet } from "@/lib/datesheet";
import { toast } from "sonner";
import { Link } from "react-router-dom";

export default function ExportPage() {
  const { exams, lastAllocation } = useSeatify();
  const { rows } = generateDatesheet(exams);

  return (
    <>
      <PageHeader
        title="PDF Export"
        subtitle="A4-formatted, print-ready documents."
        icon={<FileDown className="w-6 h-6" />}
      />
      <div className="container py-6 lg:py-8 grid sm:grid-cols-2 gap-4">
        <div className="card-elevated p-6 flex flex-col">
          <div className="w-12 h-12 rounded-xl bg-gradient-indigo text-primary-foreground dark:text-slate-100 grid place-items-center mb-4 shadow-md">
            <Grid3x3 className="w-6 h-6" />
          </div>
          <h3 className="font-display font-bold text-lg dark:text-slate-100">Seating Plan</h3>
          <p className="text-sm text-muted-foreground dark:text-slate-400 mt-1 flex-1">
            Room-wise A4 grid. Header with college and exam meta, footer with HOD signature line.
          </p>
          <Button
            className="mt-4"
            disabled={!lastAllocation}
            onClick={() => {
              if (!lastAllocation) return;
              exportSeatingPDF(lastAllocation);
              toast.success("Seating PDF downloaded");
            }}
          >
            <Download className="w-4 h-4 mr-2" /> Download seating PDF
          </Button>
          {!lastAllocation && (
            <p className="text-xs text-muted-foreground dark:text-slate-400 mt-2">
              Run an allocation first → <Link to="/seating" className="underline text-primary dark:text-amber-400">Seat Allocation</Link>
            </p>
          )}
        </div>

        <div className="card-elevated p-6 flex flex-col">
          <div className="w-12 h-12 rounded-xl bg-gradient-amber text-accent-foreground dark:text-slate-100 grid place-items-center mb-4 shadow-amber">
            <FileText className="w-6 h-6" />
          </div>
          <h3 className="font-display font-bold text-lg dark:text-slate-100">Datesheet</h3>
          <p className="text-sm text-muted-foreground dark:text-slate-400 mt-1 flex-1">
            Clean tabular schedule grouped by date, with semester / branch / course code columns.
          </p>
          <Button
            className="mt-4"
            disabled={!rows.length}
            onClick={() => {
              exportDatesheetPDF(rows);
              toast.success("Datesheet PDF downloaded");
            }}
          >
            <Download className="w-4 h-4 mr-2" /> Download datesheet PDF
          </Button>
        </div>
      </div>
    </>
  );
}
