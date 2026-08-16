"use client";

import { useEffect, useMemo, useState } from "react";
import type { MapLayerMouseEvent } from "maplibre-gl";
import type { MunicipalitySummary } from "@/lib/types";
import { tierOf } from "@/lib/scoring";
import { TIER_TEXT, TIER_LABEL } from "@/lib/tiers";
import { MUNICIPALITY_LAYER_ID } from "./mapStyle";
import { declutter, type ScreenPoint } from "./declutter";
import { Plus, Minus } from "@/components/icons";

export interface MapOverlayProps {
  map: import("maplibre-gl").Map | null;
  municipalities: MunicipalitySummary[];
  selectedId: number | null;
  compareIds: number[];
  province: string | null;
  onReset: () => void;
}

interface HoverState {
  municipality: MunicipalitySummary;
  x: number;
  y: number;
}

function scoreOf(m: MunicipalitySummary): number {
  return m.final_score ?? m.geo_score ?? 0;
}

function baseRadius(m: MunicipalitySummary): number {
  return 3.5 + scoreOf(m) * 5.5;
}

export default function MapOverlay({
  map,
  municipalities,
  selectedId,
  compareIds,
  province,
  onReset,
}: MapOverlayProps) {
  const [visibleIds, setVisibleIds] = useState<Set<number>>(new Set());
  const [hover, setHover] = useState<HoverState | null>(null);
  const [, forceRerender] = useState(0);

  const plottable = useMemo(
    () => municipalities.filter((m) => m.lat != null && m.lon != null),
    [municipalities]
  );

  // Declutter recompute (set of municipalities whose ring/tooltip
  // decoration is shown) + a "bump" to force a re-render so rings/tooltips
  // that are positioned via `map.project()` on every render track the map
  // during a live drag, merged into a single effect so a single move/zoom
  // tick only triggers one listener registration per event name (each
  // previously had its own `map.on`/`map.off` pair for the same events,
  // costing two renders per tick).
  //
  // The declutter recompute itself only runs on `moveend`/`zoomend` — it
  // does a full sort + `map.project()` calls + a greedy pairwise distance
  // scan, which is too expensive to run on every animation frame during a
  // pan/zoom gesture. The re-render "bump" still runs on every
  // `move`/`zoom` tick since ring/tooltip positions DO need to track the
  // cursor live during a drag, not just at gesture end. This does not hide
  // the underlying GL dots — MapLibre already renders every point cheaply
  // at this data volume — it only governs which dots get overlay
  // decoration (rings/labels) in dense clusters.
  useEffect(() => {
    if (!map) return;

    function recomputeDeclutter() {
      if (!map) return;
      // Pre-sort by score descending so declutter()'s priority-only sort
      // ties (the vast majority of points, which all share priority 0)
      // resolve toward the higher-scoring municipality, per the brief.
      const bySco = [...plottable].sort((a, b) => scoreOf(b) - scoreOf(a));
      const points: ScreenPoint[] = bySco.map((m) => {
        const p = map.project([m.lon as number, m.lat as number]);
        const priority =
          m.municipality_id === selectedId
            ? 2
            : compareIds.includes(m.municipality_id)
              ? 1
              : 0;
        return { id: m.municipality_id, x: p.x, y: p.y, priority };
      });
      const next = new Set(declutter(points));
      setVisibleIds((prev) => {
        if (prev.size === next.size && [...prev].every((id) => next.has(id))) {
          return prev; // no change — skip the re-render
        }
        return next;
      });
    }

    function bump() {
      forceRerender((n) => n + 1);
    }

    recomputeDeclutter();
    map.on("moveend", recomputeDeclutter);
    map.on("zoomend", recomputeDeclutter);
    map.on("resize", recomputeDeclutter);
    map.on("move", bump);
    map.on("zoom", bump);
    return () => {
      map.off("moveend", recomputeDeclutter);
      map.off("zoomend", recomputeDeclutter);
      map.off("resize", recomputeDeclutter);
      map.off("move", bump);
      map.off("zoom", bump);
    };
  }, [map, plottable, selectedId, compareIds]);

  // Hover tooltip driven by GL mousemove/mouseleave on the circle layer.
  useEffect(() => {
    if (!map) return;

    function handleMove(e: MapLayerMouseEvent) {
      const feature = e.features?.[0];
      const id = feature?.properties?.municipality_id;
      const municipality = municipalities.find((m) => m.municipality_id === id);
      if (!municipality) {
        setHover(null);
        return;
      }
      setHover({ municipality, x: e.point.x, y: e.point.y });
    }
    function handleLeave() {
      setHover(null);
    }

    map.on("mousemove", MUNICIPALITY_LAYER_ID, handleMove);
    map.on("mouseleave", MUNICIPALITY_LAYER_ID, handleLeave);
    return () => {
      map.off("mousemove", MUNICIPALITY_LAYER_ID, handleMove);
      map.off("mouseleave", MUNICIPALITY_LAYER_ID, handleLeave);
    };
  }, [map, municipalities]);

  if (!map) return null;

  const containerWidth = map.getContainer().clientWidth;

  const selected = plottable.find((m) => m.municipality_id === selectedId) ?? null;
  const compareMunicipalities = plottable.filter((m) =>
    compareIds.includes(m.municipality_id)
  );

  const selectedName = selected?.name ?? null;
  const breadcrumb = [
    "Philippines",
    province ?? undefined,
    selectedName ?? undefined,
  ]
    .filter(Boolean)
    .join(" / ");

  return (
    <div className="pointer-events-none absolute inset-0">
      {/* Compare rings */}
      {compareMunicipalities.map((m) => {
        if (!visibleIds.has(m.municipality_id)) return null;
        const p = map.project([m.lon as number, m.lat as number]);
        const r = baseRadius(m);
        return (
          <Ring
            key={`compare-${m.municipality_id}`}
            x={p.x}
            y={p.y}
            radii={[r + 4, r + 6.5]}
            color="var(--color-accent-deep)"
          />
        );
      })}

      {/* Selected ring + callout */}
      {selected && visibleIds.has(selected.municipality_id) && (
        <>
          {(() => {
            const p = map.project([selected.lon as number, selected.lat as number]);
            return (
              <>
                <Ring x={p.x} y={p.y} radii={[14, 17.5]} color="var(--color-panel-dark)" />
                <div
                  className="pointer-events-none absolute rounded-md border bg-white px-2.5 py-1.5 text-xs shadow-sm"
                  style={{
                    left: p.x + 20,
                    top: p.y - 28,
                    borderColor: "var(--color-hairline)",
                  }}
                >
                  <div className="font-medium">{selected.name}</div>
                  <div style={{ fontVariantNumeric: "tabular-nums" }}>
                    {scoreOf(selected).toFixed(2)}
                  </div>
                </div>
              </>
            );
          })()}
        </>
      )}

      {/* Hover tooltip */}
      {hover && (
        <HoverTooltip hover={hover} containerWidth={containerWidth} />
      )}

      {/* Breadcrumb chip */}
      <div
        className="pointer-events-none absolute left-3 top-3 rounded-md border bg-white/90 px-3 py-2 text-[11px] uppercase tracking-wide"
        style={{ borderColor: "var(--color-hairline)" }}
      >
        {breadcrumb}
      </div>

      {/* Reset chip */}
      {(province != null || selectedId != null) && (
        <button
          type="button"
          onClick={onReset}
          className="pointer-events-auto absolute right-3 top-3 rounded-md border bg-white/90 px-3 py-2 text-[11px] uppercase tracking-wide"
          style={{ borderColor: "var(--color-hairline)" }}
        >
          All Philippines
        </button>
      )}

      {/* Zoom buttons */}
      <div className="pointer-events-auto absolute bottom-10 right-3 flex flex-col overflow-hidden rounded-md border bg-white" style={{ borderColor: "var(--color-hairline)" }}>
        <button
          type="button"
          aria-label="Zoom in"
          onClick={() => map.zoomIn({ duration: 200 })}
          className="flex h-[30px] w-[30px] items-center justify-center border-b"
          style={{ borderColor: "var(--color-hairline)" }}
        >
          <Plus size={14} />
        </button>
        <button
          type="button"
          aria-label="Zoom out"
          onClick={() => map.zoomOut({ duration: 200 })}
          className="flex h-[30px] w-[30px] items-center justify-center"
        >
          <Minus size={14} />
        </button>
      </div>

      {/* Attribution */}
      <div className="pointer-events-none absolute bottom-2 right-3 text-[9px] text-gray-500">
        Geometry © Natural Earth · Scores Helio v0.4 · Aug 2026
      </div>
    </div>
  );
}

function Ring({
  x,
  y,
  radii,
  color,
}: {
  x: number;
  y: number;
  radii: [number, number];
  color: string;
}) {
  return (
    <>
      {radii.map((r) => (
        <div
          key={r}
          className="pointer-events-none absolute rounded-full"
          style={{
            left: x,
            top: y,
            width: r * 2,
            height: r * 2,
            border: `1.5px solid ${color}`,
            transform: "translate(-50%, -50%)",
          }}
        />
      ))}
    </>
  );
}

function HoverTooltip({
  hover,
  containerWidth,
}: {
  hover: HoverState;
  containerWidth: number;
}) {
  const { municipality, x, y } = hover;
  const flip = x > containerWidth * 0.7;
  const tier = tierOf(municipality.final_score);
  const score = scoreOf(municipality);

  return (
    <div
      className="pointer-events-none absolute rounded-md border bg-white px-3 py-2 shadow-sm"
      style={{
        left: x,
        top: y,
        transform: flip ? "translate(-100%, -50%) translateX(-12px)" : "translate(0, -50%) translateX(12px)",
        borderColor: "var(--color-hairline)",
      }}
    >
      <div className="text-base font-medium">{municipality.name}</div>
      <div className="text-[11px] uppercase tracking-wide text-gray-600">
        {municipality.province} · {score.toFixed(2)}
      </div>
      <div className="text-xs" style={{ color: TIER_TEXT[tier] }}>
        {TIER_LABEL[tier]}
      </div>
    </div>
  );
}
