"use client";

import type { MunicipalitySummary } from "@/lib/types";
import { usePrint } from "@/lib/usePrint";
import TierTag from "@/components/Sidebar/TierTag";
import DialogShell from "./DialogShell";

export interface ComparisonDialogProps {
  open: boolean;
  onClose: () => void;
  municipalities: MunicipalitySummary[]; // pre-filtered to compareIds by the caller
}

const PRINT_TARGET_ID = "comparison-dialog";

function fmt(value: number | null, digits = 3): string {
  return value == null ? "—" : value.toFixed(digits);
}

const ROWS: { label: string; render: (m: MunicipalitySummary) => string }[] = [
  { label: "Score", render: (m) => fmt(m.final_score) },
  { label: "Geo", render: (m) => fmt(m.geo_score) },
  { label: "Web", render: (m) => fmt(m.web_score) },
  { label: "Irradiance", render: (m) => fmt(m.solar_irradiance, 1) },
  { label: "Population", render: (m) => (m.population == null ? "—" : m.population.toLocaleString()) },
  { label: "Income", render: (m) => m.income_class ?? "—" },
];

export default function ComparisonDialog({ open, onClose, municipalities }: ComparisonDialogProps) {
  const print = usePrint(PRINT_TARGET_ID);

  return (
    <DialogShell
      open={open}
      onClose={onClose}
      kicker="Comparison"
      title={`${municipalities.length} municipalities`}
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
      <div className="flex gap-3 overflow-x-auto">
        {municipalities.map((m) => (
          <div
            key={m.municipality_id}
            className="rounded-md border p-3"
            style={{ minWidth: "170px", borderColor: "var(--color-hairline)" }}
          >
            <p className="truncate font-medium">{m.name}</p>
            <p className="truncate text-[11px] text-gray-500">{m.province}</p>
            <div className="mt-1.5">
              <TierTag finalScore={m.final_score} />
            </div>
            <div className="mt-3 space-y-1">
              {ROWS.map((row) => (
                <div key={row.label} className="flex items-center justify-between text-[12px]">
                  <span className="text-gray-500">{row.label}</span>
                  <span className="tabular-nums">{row.render(m)}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </DialogShell>
  );
}
