"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useProvinceReport } from "@/lib/hooks";
import { getProvinceReportDownloadUrl } from "@/lib/api";
import { usePrint, filenameSafe } from "@/lib/usePrint";
import DialogShell from "./DialogShell";

export interface ReportDialogProps {
  open: boolean;
  onClose: () => void;
  province: string | null; // dialog renders nothing meaningful if null while open — caller guarantees province is set before opening (see Task 12's onOpenReport guard)
}

const PRINT_TARGET_ID = "report-dialog";

export default function ReportDialog({ open, onClose, province }: ReportDialogProps) {
  const { data, isLoading, isError } = useProvinceReport(open ? province : null);
  const print = usePrint(
    PRINT_TARGET_ID,
    () => `${filenameSafe(province ?? "Philippines")}_Solar_Opportunity_Report`
  );

  // Backend returns 200 with available: false (and a message) when the
  // province has no stored report — downloads make no sense in that state.
  const unavailable = !isLoading && !isError && data?.available === false;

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
          {province &&
            (unavailable ? (
              <span
                role="link"
                aria-disabled="true"
                className="cursor-not-allowed rounded border px-3 py-1.5 text-[13px] font-medium opacity-50"
                style={{ borderColor: "var(--color-hairline)" }}
              >
                Download report (.md)
              </span>
            ) : (
              <a
                href={getProvinceReportDownloadUrl(province)}
                download
                className="rounded border px-3 py-1.5 text-[13px] font-medium"
                style={{ borderColor: "var(--color-hairline)" }}
              >
                Download report (.md)
              </a>
            ))}
          <button
            type="button"
            onClick={print}
            disabled={unavailable}
            aria-disabled={unavailable}
            className="rounded border px-3 py-1.5 text-[13px] font-medium disabled:cursor-not-allowed disabled:opacity-50"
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
        {unavailable && data && (
          <p className="text-sm text-gray-500">
            {data.message ?? `No report is available yet for ${data.province}.`}
          </p>
        )}
        {!isLoading && !isError && data && !unavailable && (
          <div className="prose prose-sm max-w-none text-[14.5px] leading-normal">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{data.markdown}</ReactMarkdown>
          </div>
        )}
      </div>
    </DialogShell>
  );
}
