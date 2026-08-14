import type { ScoreBreakdown as ScoreBreakdownType } from "@/lib/types";

function fmtPct(n: number): string {
  return `${Math.round(n * 100)}%`;
}

export default function ScoreBreakdown({ breakdown }: { breakdown: ScoreBreakdownType }) {
  const { geo, web, weights, final_weights, final_score } = breakdown;

  return (
    <div className="space-y-4 text-sm">
      <div>
        <p className="mb-1 font-medium">Geo Score (solar irradiance, income, population density)</p>
        <table className="w-full border-collapse">
          <thead>
            <tr className="text-left">
              <th className="p-1">Component</th>
              <th className="p-1">Raw</th>
              <th className="p-1">Normalized (0-1)</th>
              <th className="p-1">Weight</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="p-1">Solar Irradiance</td>
              <td className="p-1">
                {geo.solar_irradiance != null ? `${geo.solar_irradiance.toFixed(2)} kWh/m²/day` : "—"}
              </td>
              <td className="p-1">{geo.solar_norm != null ? geo.solar_norm.toFixed(3) : "—"}</td>
              <td className="p-1">{fmtPct(weights.solar)}</td>
            </tr>
            <tr>
              <td className="p-1">Income Class</td>
              <td className="p-1">{geo.income_class ?? "—"}</td>
              <td className="p-1">{geo.income_norm != null ? geo.income_norm.toFixed(3) : "—"}</td>
              <td className="p-1">{fmtPct(weights.income)}</td>
            </tr>
            <tr>
              <td className="p-1">Population Density</td>
              <td className="p-1">
                {geo.pop_density != null ? `${geo.pop_density.toFixed(1)} ppl/km²` : "—"}
              </td>
              <td className="p-1">
                {geo.pop_density_norm != null ? geo.pop_density_norm.toFixed(3) : "—"}
              </td>
              <td className="p-1">{fmtPct(weights.population)}</td>
            </tr>
          </tbody>
        </table>
        <p className="mt-1 text-gray-600">
          {geo.geo_score != null
            ? `Geo Score = ${fmtPct(weights.solar)}×Solar + ${fmtPct(weights.income)}×Income + ${fmtPct(weights.population)}×Pop. Density = ${geo.geo_score.toFixed(3)}`
            : "Geo Score not available"}
        </p>
      </div>

      {web == null ? (
        <p className="text-gray-600">
          No web intelligence cached yet — Web Score and Solar Opportunity Score not available.
        </p>
      ) : (
        <div>
          <p className="mb-1 font-medium">Web Score (commercial activity signals from Google Places)</p>
          <table className="w-full border-collapse">
            <thead>
              <tr className="text-left">
                <th className="p-1">Component</th>
                <th className="p-1">Raw</th>
                <th className="p-1">Normalized (0-1)</th>
                <th className="p-1">Weight</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="p-1">Business Density</td>
                <td className="p-1">{web.business_count ?? "—"} businesses (capped at 20)</td>
                <td className="p-1">
                  {web.business_density != null ? web.business_density.toFixed(3) : "—"}
                </td>
                <td className="p-1">{fmtPct(web.weights.business_density)}</td>
              </tr>
              <tr>
                <td className="p-1">Price Signal</td>
                <td className="p-1">{web.avg_price_level ?? "—"}/4 avg price level</td>
                <td className="p-1">{web.price_signal != null ? web.price_signal.toFixed(3) : "—"}</td>
                <td className="p-1">{fmtPct(web.weights.price_signal)}</td>
              </tr>
              <tr>
                <td className="p-1">Rating Signal</td>
                <td className="p-1">{web.avg_rating ?? "—"}/5 avg rating</td>
                <td className="p-1">{web.rating_signal != null ? web.rating_signal.toFixed(3) : "—"}</td>
                <td className="p-1">{fmtPct(web.weights.rating_signal)}</td>
              </tr>
              <tr>
                <td className="p-1">Anchor Signal</td>
                <td className="p-1">
                  {web.commercial_anchors ?? "—"} commercial/industrial anchors (capped at 5)
                </td>
                <td className="p-1">{web.anchor_signal != null ? web.anchor_signal.toFixed(3) : "—"}</td>
                <td className="p-1">{fmtPct(web.weights.anchor_signal)}</td>
              </tr>
            </tbody>
          </table>
          <p className="mt-1 text-gray-600">
            {web.web_score != null
              ? `Web Score = ${fmtPct(web.weights.business_density)}×Density + ${fmtPct(web.weights.price_signal)}×Price + ${fmtPct(web.weights.rating_signal)}×Rating + ${fmtPct(web.weights.anchor_signal)}×Anchors = ${web.web_score.toFixed(3)}`
              : "Web Score not available"}
          </p>
        </div>
      )}

      {final_score != null && (
        <p className="text-gray-600">
          Solar Opportunity Score = {fmtPct(final_weights.geo)}×Geo Score + {fmtPct(final_weights.web)}×Web
          Score = {final_score.toFixed(3)}
        </p>
      )}
    </div>
  );
}
