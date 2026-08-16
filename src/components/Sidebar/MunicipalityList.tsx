"use client";

import { useMemo } from "react";
import type { MunicipalitySummary } from "@/lib/types";
import { Check } from "@/components/icons";
import TierTag from "./TierTag";

export interface MunicipalityListProps {
  municipalities: MunicipalitySummary[];
  search: string;
  onSearchChange: (v: string) => void;
  province: string | null;
  onProvinceChange: (v: string | null) => void;
  selectedId: number | null;
  onSelect: (id: number) => void;
  compareIds: number[];
  onToggleCompare: (id: number) => void;
  onCompareIdsChange: (ids: number[]) => void; // bulk set, used by Select/Unselect all
  onOpenReport: () => void; // only called when province != null
}

export default function MunicipalityList({
  municipalities,
  search,
  onSearchChange,
  province,
  onProvinceChange,
  selectedId,
  onSelect,
  compareIds,
  onToggleCompare,
  onCompareIdsChange,
  onOpenReport,
}: MunicipalityListProps) {
  const provinces = useMemo(
    () => Array.from(new Set(municipalities.map((m) => m.province))).sort(),
    [municipalities]
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    let rows = municipalities;
    if (province != null) {
      rows = rows.filter((m) => m.province === province);
    }
    if (query) {
      rows = rows.filter((m) => m.name.toLowerCase().includes(query));
    }
    return [...rows].sort((a, b) => {
      if (a.final_score == null && b.final_score == null) return 0;
      if (a.final_score == null) return 1;
      if (b.final_score == null) return -1;
      return b.final_score - a.final_score;
    });
  }, [municipalities, province, search]);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="px-2 pt-2">
        <label
          htmlFor="municipality-search"
          className="block text-[10px] font-medium uppercase tracking-wide text-gray-500"
        >
          Search
        </label>
        <input
          id="municipality-search"
          type="text"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Municipality name…"
          className="mt-1 w-full rounded border border-[var(--color-hairline)] px-2 py-1.5 text-sm outline-none focus:border-[var(--color-accent)]"
        />
      </div>

      <div className="px-2 pt-2">
        <label
          htmlFor="province-filter"
          className="block text-[10px] font-medium uppercase tracking-wide text-gray-500"
        >
          Province
        </label>
        <select
          id="province-filter"
          value={province ?? ""}
          onChange={(e) => onProvinceChange(e.target.value === "" ? null : e.target.value)}
          className="mt-1 w-full rounded border border-[var(--color-hairline)] px-2 py-1.5 text-sm outline-none focus:border-[var(--color-accent)]"
        >
          <option value="">All provinces</option>
          {provinces.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-center justify-between px-2 pb-1 pt-2 text-xs text-gray-500">
        <span>{filtered.length} municipalities</span>
        <div className="flex items-center gap-3">
          {province != null && filtered.length > 0 && (
            <button
              type="button"
              onClick={() => {
                const filteredIds = filtered.map((m) => m.municipality_id);
                const allSelected = filteredIds.every((id) => compareIds.includes(id));
                onCompareIdsChange(
                  allSelected
                    ? compareIds.filter((id) => !filteredIds.includes(id))
                    : Array.from(new Set([...compareIds, ...filteredIds]))
                );
              }}
              className="text-[var(--color-accent-deep)] hover:underline"
            >
              {filtered.every((m) => compareIds.includes(m.municipality_id)) ? "Unselect all" : "Select all"}
            </button>
          )}
          {province != null && (
            <button
              type="button"
              onClick={onOpenReport}
              className="text-[var(--color-accent-deep)] hover:underline"
            >
              Province report ›
            </button>
          )}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {filtered.map((m) => {
          const isComparing = compareIds.includes(m.municipality_id);
          return (
            <div
              key={m.municipality_id}
              onClick={() => onSelect(m.municipality_id)}
              className={`grid cursor-pointer grid-cols-[auto_1fr_auto_auto] items-center gap-2.5 border-b border-[var(--color-hairline)] px-2 py-2.5 ${
                m.municipality_id === selectedId ? "bg-[var(--color-accent-tint)]" : ""
              }`}
            >
              <button
                type="button"
                aria-label={isComparing ? "Remove from compare" : "Add to compare"}
                aria-pressed={isComparing}
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleCompare(m.municipality_id);
                }}
                className="flex h-4 w-4 items-center justify-center rounded-sm border border-[var(--color-hairline)]"
              >
                {isComparing && <Check size={11} color="var(--color-accent)" strokeWidth={3} />}
              </button>

              <div className="min-w-0">
                <p className="truncate text-[13.5px] font-medium">{m.name}</p>
                <p className="truncate text-[11px] text-gray-500">
                  geo {m.geo_score != null ? m.geo_score.toFixed(3) : "—"} · pop{" "}
                  {m.population != null ? m.population.toLocaleString() : "—"}
                </p>
              </div>

              <span className="text-right text-[14px] font-medium tabular-nums">
                {m.final_score != null ? m.final_score.toFixed(3) : "—"}
              </span>

              <TierTag finalScore={m.final_score} />
            </div>
          );
        })}
      </div>
    </div>
  );
}
