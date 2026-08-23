"use client";

import { useScoreBreakdown } from "@/lib/hooks";

export interface ScoreBreakdownViewProps {
  municipalityId: number;
  municipalityName: string;
  onBack: () => void;
}

function fmtPct(n: number): string {
  return `${Math.round(n * 100)}%`;
}

function fmt3(n: number | null | undefined): string {
  return n != null ? n.toFixed(3) : "—";
}

export default function ScoreBreakdownView({
  municipalityId,
  municipalityName,
  onBack,
}: ScoreBreakdownViewProps) {
  const { data: breakdown, isLoading, isError } = useScoreBreakdown(municipalityId);

  if (isLoading) return <p className="p-3 text-sm text-gray-600">Loading score breakdown…</p>;
  if (isError || !breakdown) return <p className="p-3 text-sm text-amber-700">Score breakdown not found.</p>;

  const { geo, web, weights, final_weights, final_score } = breakdown;

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto p-3 text-sm">
      <button
        type="button"
        onClick={onBack}
        className="mb-3 self-start text-left text-xs text-[var(--color-accent-deep)] hover:underline"
      >
        ‹ {municipalityName}
      </button>

      <h2 className="text-[22px] font-medium leading-tight">Score breakdown</h2>

      <p className="mt-2 text-gray-600">
        Solar Opportunity {fmt3(final_score)} = {fmtPct(final_weights.geo)} × Geo {fmt3(geo.geo_score)} +{" "}
        {fmtPct(final_weights.web)} × Web {web?.web_score != null ? fmt3(web.web_score) : "—"}
      </p>

      <div className="mt-4">
        <p className="mb-1 font-medium">Geo Score</p>
        <table className="w-full border-collapse">
          <thead>
            <tr className="text-left">
              <th className="p-1">Component</th>
              <th className="p-1">Raw</th>
              <th className="p-1">Norm</th>
              <th className="p-1 text-right">Wt</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="p-1">Irradiance</td>
              <td className="p-1">
                {geo.solar_irradiance != null ? `${geo.solar_irradiance.toFixed(2)} kWh/m²/day` : "—"}
              </td>
              <td className="p-1">{fmt3(geo.solar_norm)}</td>
              <td className="p-1 text-right tabular-nums">{fmtPct(weights.solar)}</td>
            </tr>
            <tr>
              <td className="p-1">Income</td>
              <td className="p-1">{geo.income_class ?? "—"}</td>
              <td className="p-1">{fmt3(geo.income_norm)}</td>
              <td className="p-1 text-right tabular-nums">{fmtPct(weights.income)}</td>
            </tr>
            <tr>
              <td className="p-1">Population Density</td>
              <td className="p-1">
                {geo.pop_density != null ? `${geo.pop_density.toFixed(1)} ppl/km²` : "—"}
              </td>
              <td className="p-1">{fmt3(geo.pop_density_norm)}</td>
              <td className="p-1 text-right tabular-nums">{fmtPct(weights.population)}</td>
            </tr>
          </tbody>
        </table>
        <p className="mt-1 text-gray-600">
          Geo Score = {fmtPct(weights.solar)}×Solar + {fmtPct(weights.income)}×Income +{" "}
          {fmtPct(weights.population)}×Pop. Density = {fmt3(geo.geo_score)}
        </p>
      </div>

      {web == null ? (
        <p className="mt-4 italic text-gray-600">Web signals are still being gathered…</p>
      ) : (
        <div className="mt-4">
          <p className="mb-1 font-medium">Web Score</p>
          <table className="w-full border-collapse">
            <thead>
              <tr className="text-left">
                <th className="p-1">Component</th>
                <th className="p-1">Raw</th>
                <th className="p-1">Norm</th>
                <th className="p-1 text-right">Wt</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="p-1">Business Density</td>
                <td className="p-1">{web.business_count ?? "—"} businesses (capped at 20)</td>
                <td className="p-1">{fmt3(web.business_density)}</td>
                <td className="p-1 text-right tabular-nums">{fmtPct(web.weights.business_density)}</td>
              </tr>
              <tr>
                <td className="p-1">Price Signal</td>
                <td className="p-1">{web.avg_price_level ?? "—"}/4 avg price level</td>
                <td className="p-1">{fmt3(web.price_signal)}</td>
                <td className="p-1 text-right tabular-nums">{fmtPct(web.weights.price_signal)}</td>
              </tr>
              <tr>
                <td className="p-1">Rating Signal</td>
                <td className="p-1">{web.avg_rating ?? "—"}/5 avg rating</td>
                <td className="p-1">{fmt3(web.rating_signal)}</td>
                <td className="p-1 text-right tabular-nums">{fmtPct(web.weights.rating_signal)}</td>
              </tr>
              <tr>
                <td className="p-1">Anchor Signal</td>
                <td className="p-1">
                  {web.commercial_anchors ?? "—"} commercial/industrial anchors (capped at 5)
                </td>
                <td className="p-1">{fmt3(web.anchor_signal)}</td>
                <td className="p-1 text-right tabular-nums">{fmtPct(web.weights.anchor_signal)}</td>
              </tr>
            </tbody>
          </table>
          <p className="mt-1 text-gray-600">
            Web Score = {fmtPct(web.weights.business_density)}×Density +{" "}
            {fmtPct(web.weights.price_signal)}×Price + {fmtPct(web.weights.rating_signal)}×Rating +{" "}
            {fmtPct(web.weights.anchor_signal)}×Anchors = {fmt3(web.web_score)}
          </p>
        </div>
      )}

      <div className="mt-4 border-t border-[var(--color-text)] pt-2 text-right">
        <p className="text-[10px] uppercase tracking-wide text-gray-500">Solar Opportunity Score</p>
        <p className="text-[30px] font-medium tabular-nums">{fmt3(final_score)}</p>
      </div>
    </div>
  );
}
