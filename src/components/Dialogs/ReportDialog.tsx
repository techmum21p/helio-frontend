"use client";

import { useProvinceReport } from "@/lib/hooks";
import { getProvinceReportDownloadUrl } from "@/lib/api";
import { usePrint } from "@/lib/usePrint";
import DialogShell from "./DialogShell";

export interface ReportDialogProps {
  open: boolean;
  onClose: () => void;
  province: string | null; // dialog renders nothing meaningful if null while open — caller guarantees province is set before opening (see Task 12's onOpenReport guard)
}

const PRINT_TARGET_ID = "report-dialog";

export default function ReportDialog({ open, onClose, province }: ReportDialogProps) {
  const { data, isLoading, isError } = useProvinceReport(open ? province : null);
  const print = usePrint(PRINT_TARGET_ID);

  return (
    <DialogShell
      open={open}
      onClose={onClose}
      kicker="Report"
      title={province ?? ""}
      printTargetId={PRINT_TARGET_ID}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="rounded border px-3 py-1.5 text-[13px]"
            style={{ borderColor: "var(--color-hairline)" }}
          >
            Close
          </button>
          {province && (
            <a
              href={getProvinceReportDownloadUrl(province)}
              download
              className="rounded border px-3 py-1.5 text-[13px] font-medium"
              style={{ borderColor: "var(--color-hairline)" }}
            >
              Download report (.md)
            </a>
          )}
          <button
            type="button"
            onClick={print}
            className="rounded border px-3 py-1.5 text-[13px] font-medium"
            style={{ borderColor: "var(--color-accent)", color: "var(--color-accent-deep)" }}
          >
            Download PDF
          </button>
        </>
      }
    >
      <div className="max-h-[60vh] overflow-y-auto">
        {isLoading && <p className="text-sm text-gray-500">Loading report…</p>}
        {isError && <p className="text-sm text-red-600">Failed to load report.</p>}
        {!isLoading && !isError && data && (
          <pre className="whitespace-pre-wrap font-[inherit] text-sm">{data.markdown}</pre>
        )}
      </div>
    </DialogShell>
  );
}
