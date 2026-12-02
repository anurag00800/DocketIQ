"use client";
// csv-dialog.tsx — import new cases from a spreadsheet (CSV), with a column guide and
// clear row-by-row errors before anything is saved.
import { useState } from "react";
import { FileSpreadsheet, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { IMPORT_COLUMNS, caseType, parseCasesCsv } from "@/lib/engine";
import type { ImportResult } from "@/lib/engine";
import { useDemo } from "@/lib/data/demo";

export function CsvImportDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { day, court, importCases } = useDemo();
  const [result, setResult] = useState<ImportResult | null>(null);
  const [fileName, setFileName] = useState("");

  async function onFile(file: File | undefined) {
    if (!file) return;
    setFileName(file.name);
    setResult(parseCasesCsv(await file.text(), court, day.nextIndex));
  }

  function doImport() {
    if (!result?.inputs.length) return;
    importCases(result.inputs);
    toast.success(`Imported ${result.inputs.length} cases and re-planned the day.`);
    setResult(null);
    setFileName("");
    onClose();
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) { setResult(null); setFileName(""); onClose(); } }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold">Import cases from a spreadsheet (CSV)</DialogTitle>
          <DialogDescription>
            Save your sheet as CSV (Excel: File → Save As → CSV). Only <b>name</b> is required; the case type is detected from the
            description if you leave it empty. Nothing is saved until you press Import.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl bg-navy px-4 text-sm font-semibold text-white hover:bg-navy/90">
            <Upload className="size-4" aria-hidden /> Choose CSV file
            <input type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
          </label>
          <a href="/sample-cases.csv" download className="inline-flex h-10 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-navy ring-1 ring-border hover:bg-secondary">
            <FileSpreadsheet className="size-4" aria-hidden /> Download sample file
          </a>
          {fileName && <span className="text-xs text-muted-foreground">{fileName}</span>}
        </div>

        {result && (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2 text-sm">
              <span className="rounded-full bg-ok-soft px-3 py-1 font-semibold text-ok">{result.inputs.length} rows ready</span>
              <span className={`rounded-full px-3 py-1 font-semibold ${result.errors.length ? "bg-hi-soft text-hi" : "bg-secondary text-muted-foreground"}`}>
                {result.errors.length} problem{result.errors.length === 1 ? "" : "s"}
              </span>
            </div>
            {result.errors.length > 0 && (
              <ul className="max-h-40 space-y-1 overflow-auto rounded-xl bg-hi-soft/60 p-3 text-xs">
                {result.errors.map((e, i) => (
                  <li key={i}><b>Row {e.row}:</b> {e.message}</li>
                ))}
              </ul>
            )}
            {result.inputs.length > 0 && (
              <div className="max-h-48 overflow-auto rounded-xl ring-1 ring-border">
                <table className="w-full text-xs">
                  <thead className="sticky top-0 bg-secondary text-left"><tr><th className="p-2">Name</th><th className="p-2">Type</th><th className="p-2">Custody</th><th className="p-2">Flags</th></tr></thead>
                  <tbody>
                    {result.inputs.map((i) => (
                      <tr key={i.id} className="border-t border-border">
                        <td className="p-2 font-medium">{i.name}</td>
                        <td className="p-2">{caseType(i.type).name}</td>
                        <td className="p-2">{i.custodyDays ? `${i.custodyDays} days` : "–"}</td>
                        <td className="p-2">{Object.entries(i.flags).filter(([, v]) => v).map(([k]) => k).join(", ") || "–"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        <details className="rounded-xl bg-secondary/60 p-3 text-xs">
          <summary className="cursor-pointer font-semibold">Column guide ({IMPORT_COLUMNS.length} columns)</summary>
          <table className="mt-2 w-full">
            <tbody>
              {IMPORT_COLUMNS.map((c) => (
                <tr key={c.name} className="border-t border-border/60 align-top">
                  <td className="py-1.5 pr-3 font-mono font-semibold">{c.name}</td>
                  <td className="py-1.5 pr-3">{c.meaning}</td>
                  <td className="py-1.5 text-muted-foreground">e.g. {c.example}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button className="bg-navy" disabled={!result?.inputs.length} onClick={doImport}>
            Import {result?.inputs.length ?? 0} cases
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
