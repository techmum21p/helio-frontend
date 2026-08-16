"use client";

import { useMunicipality } from "@/lib/hooks";
import TierTag from "./TierTag";

export interface DetailPanelProps {
  municipalityId: number;
  onBack: () => void;
  onOpenBreakdown: () => void;
  onOpenReport: () => void;
}

export default function DetailPanel({
  municipalityId,
  onBack,
  onOpenBreakdown,
  onOpenReport,
}: DetailPanelProps) {
  const { data: detail, isLoading, isError } = useMunicipality(municipalityId);

  if (isLoading) return <p className="p-3 text-sm text-gray-600">Checking assessment freshness…</p>;
  if (isError || !detail) return <p className="p-3 text-sm text-amber-700">Municipality not found.</p>;

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto p-3">
      <button
        type="button"
        onClick={onBack}
        className="mb-3 self-start text-left text-xs text-[var(--color-accent-deep)] hover:underline"
      >
        ‹ Back to {detail.province}
      </button>

      <h2 className="text-[27px] font-medium leading-tight">{detail.name}</h2>
      <div className="mt-1 flex items-center gap-2">
        <p className="text-[10px] uppercase tracking-wide text-gray-500">
          {detail.province} · {detail.income_class ?? "Income class unknown"}
        </p>
        <TierTag finalScore={detail.final_score} />
      </div>

      <div className="mt-4 grid grid-cols-2 divide-x divide-y divide-[var(--color-hairline)] border border-[var(--color-hairline)]">
        <StatCell
          label="Solar Opportunity"
          value={detail.final_score != null ? detail.final_score.toFixed(3) : "—"}
        />
        <StatCell label="Geo Score" value={detail.geo_score != null ? detail.geo_score.toFixed(3) : "—"} />
        <StatCell
          label="Irradiance kWh/m²/d"
          value={detail.solar_irradiance != null ? detail.solar_irradiance.toFixed(2) : "—"}
        />
        <StatCell
          label="Population"
          value={detail.population != null ? detail.population.toLocaleString() : "—"}
        />
      </div>

      <p className="mt-4 text-justify text-sm">
        {detail.assessment ?? "Assessment not yet available."}
      </p>

      {detail.opportunities.length > 0 && (
        <div className="mt-3">
          <p className="text-[10px] uppercase tracking-wide text-[var(--color-tier-high-text)]">
            Opportunity
          </p>
          <ul className="mt-1 list-disc space-y-0.5 pl-4 text-sm">
            {detail.opportunities.map((o, i) => (
              <li key={i}>{o}</li>
            ))}
          </ul>
        </div>
      )}

      {detail.risks.length > 0 && (
        <div className="mt-3">
          <p className="text-[10px] uppercase tracking-wide text-[var(--color-tier-low-text)]">Risk</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-4 text-sm">
            {detail.risks.map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-4 flex gap-2">
        <button
          type="button"
          onClick={onOpenBreakdown}
          className="rounded border border-[var(--color-accent)] px-3 py-1.5 text-xs font-medium text-[var(--color-accent-deep)] hover:bg-[var(--color-accent-tint)]"
        >
          Score breakdown
        </button>
        <button
          type="button"
          onClick={onOpenReport}
          className="rounded border border-[var(--color-hairline)] px-3 py-1.5 text-xs font-medium text-[var(--color-text)] hover:bg-[var(--color-bg)]"
        >
          Province report
        </button>
      </div>
    </div>
  );
}

function StatCell({ label, value }: { label: string; value: string }) {
  return (
    <div className="p-2.5">
      <p className="text-[10px] uppercase tracking-wide text-gray-500">{label}</p>
      <p className="text-[24px] font-medium tabular-nums">{value}</p>
    </div>
  );
}
