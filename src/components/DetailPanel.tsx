"use client";

import { useState } from "react";
import { useMunicipality, useScoreBreakdown, useProvinceReport } from "@/lib/hooks";
import { getProvinceReportDownloadUrl } from "@/lib/api";
import ScoreBreakdown from "./ScoreBreakdown";

export default function DetailPanel({ municipalityId }: { municipalityId: number }) {
  const { data: detail, isLoading, isError } = useMunicipality(municipalityId);
  const [showBreakdown, setShowBreakdown] = useState(false);
  const [showReport, setShowReport] = useState(false);

  const {
    data: breakdown,
    isLoading: breakdownLoading,
    isError: breakdownError,
  } = useScoreBreakdown(showBreakdown ? municipalityId : null);
  const {
    data: report,
    isLoading: reportLoading,
    isError: reportError,
  } = useProvinceReport(showReport && detail ? detail.province : null);

  if (isLoading) return <p className="text-sm text-gray-600">Checking assessment freshness…</p>;
  if (isError || !detail) return <p className="text-sm text-amber-700">Municipality not found.</p>;

  return (
    <div className="mt-4 space-y-3">
      <h3 className="text-lg font-semibold">
        {detail.name}, {detail.province}
      </h3>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Metric label="Geo Score" value={detail.geo_score != null ? detail.geo_score.toFixed(3) : "—"} />
        <Metric
          label="Solar Opportunity Score"
          value={detail.final_score != null ? detail.final_score.toFixed(3) : "—"}
        />
        <Metric label="Tier" value={detail.tier ?? "needs synthesis"} />
        <Metric
          label="Population"
          value={detail.population != null ? detail.population.toLocaleString() : "—"}
        />
      </div>

      {detail.assessment ? (
        <div className="space-y-1 text-sm">
          <p>
            <span className="font-medium">Assessment:</span> {detail.assessment}
          </p>
          {detail.opportunities[0] && (
            <p>
              <span className="font-medium">Opportunity:</span> {detail.opportunities[0]}
            </p>
          )}
          {detail.risks[0] && (
            <p>
              <span className="font-medium">Risk:</span> {detail.risks[0]}
            </p>
          )}
        </div>
      ) : (
        <p className="rounded bg-blue-50 p-2 text-sm text-blue-800">
          This municipality doesn&apos;t yet have a full AI assessment (no cached web intelligence to
          synthesize from without a new paid API call).
        </p>
      )}

      <details onToggle={(e) => setShowBreakdown((e.target as HTMLDetailsElement).open)}>
        <summary className="cursor-pointer text-sm font-medium">🧮 Score breakdown</summary>
        {breakdownLoading && (
          <p className="mt-2 text-sm text-gray-600">Loading score breakdown…</p>
        )}
        {breakdownError && (
          <p className="mt-2 text-sm text-amber-700">No geo score for this municipality yet.</p>
        )}
        {breakdown && (
          <div className="mt-2">
            <ScoreBreakdown breakdown={breakdown} />
          </div>
        )}
      </details>

      <details onToggle={(e) => setShowReport((e.target as HTMLDetailsElement).open)}>
        <summary className="cursor-pointer text-sm font-medium">
          📄 {detail.province} province report
        </summary>
        {reportLoading && (
          <p className="mt-2 text-sm text-gray-600">Regenerating {detail.province} report…</p>
        )}
        {reportError && (
          <p className="mt-2 text-sm text-amber-700">
            No report available yet for {detail.province}.
          </p>
        )}
        {report && (
          <div className="mt-2 space-y-2">
            <pre className="max-h-64 overflow-auto whitespace-pre-wrap text-xs">{report.markdown}</pre>
            <a
              className="inline-block rounded bg-gray-800 px-3 py-1 text-xs text-white"
              href={getProvinceReportDownloadUrl(detail.province)}
              download={`${detail.province}_report.md`}
            >
              ⬇️ Download report (.md)
            </a>
          </div>
        )}
      </details>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded border p-2 text-center">
      <p className="text-xs text-gray-500">{label}</p>
      <p className="text-base font-semibold">{value}</p>
    </div>
  );
}
