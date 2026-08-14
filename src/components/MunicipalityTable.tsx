"use client";

import { useMemo, useState } from "react";
import type { MunicipalitySummary } from "@/lib/types";

interface Props {
  municipalities: MunicipalitySummary[];
  selectedId: number | null;
  onSelect: (id: number) => void;
}

export default function MunicipalityTable({ municipalities, selectedId, onSelect }: Props) {
  const provinces = useMemo(
    () => Array.from(new Set(municipalities.map((m) => m.province))).sort(),
    [municipalities]
  );
  const [province, setProvince] = useState<string>("");

  const filtered = useMemo(() => {
    const rows = province ? municipalities.filter((m) => m.province === province) : municipalities;
    return [...rows].sort(
      (a, b) => (b.final_score ?? b.geo_score ?? 0) - (a.final_score ?? a.geo_score ?? 0)
    );
  }, [municipalities, province]);

  return (
    <div>
      <div className="mb-2">
        <label className="mr-2 text-sm font-medium" htmlFor="province-filter">
          Province
        </label>
        <select
          id="province-filter"
          className="rounded border px-2 py-1 text-sm"
          value={province}
          onChange={(e) => setProvince(e.target.value)}
        >
          <option value="">— All —</option>
          {provinces.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </div>
      <div className="max-h-72 overflow-auto rounded border">
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-gray-50">
            <tr>
              <th className="p-2 text-left">Municipality</th>
              <th className="p-2 text-left">Province</th>
              <th className="p-2 text-right">Geo Score</th>
              <th className="p-2 text-right">Solar Opportunity Score</th>
              <th className="p-2 text-left">Tier</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((m) => (
              <tr
                key={m.municipality_id}
                className={`cursor-pointer hover:bg-gray-50 ${
                  m.municipality_id === selectedId ? "bg-blue-50" : ""
                }`}
                onClick={() => onSelect(m.municipality_id)}
              >
                <td className="p-2">{m.name}</td>
                <td className="p-2">{m.province}</td>
                <td className="p-2 text-right">
                  {m.geo_score != null ? m.geo_score.toFixed(3) : "—"}
                </td>
                <td className="p-2 text-right">
                  {m.final_score != null ? m.final_score.toFixed(3) : "—"}
                </td>
                <td className="p-2">{m.tier ?? "needs synthesis"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
