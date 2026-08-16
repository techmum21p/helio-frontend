"use client";

import { useMemo } from "react";
import Map, { Source, Layer, type MapLayerMouseEvent } from "react-map-gl/maplibre";
import type { MapLibreEvent } from "maplibre-gl";
import type { MunicipalitySummary } from "@/lib/types";
import { colorOf } from "@/lib/scoring";
import { mapStyle, MUNICIPALITY_LAYER_ID } from "./mapStyle";
import "maplibre-gl/dist/maplibre-gl.css";

export interface MapPaneProps {
  municipalities: MunicipalitySummary[];
  selectedId: number | null;
  compareIds: number[];
  province: string | null;
  onSelect: (id: number) => void;
  mapRef: React.RefObject<import("maplibre-gl").Map | null>; // exposed so MapOverlay can call map.project()
}

function toFeatureCollection(municipalities: MunicipalitySummary[], province: string | null) {
  const features = municipalities
    .filter((m) => m.lat != null && m.lon != null)
    .map((m) => {
      const score = m.final_score ?? m.geo_score ?? 0;
      return {
        type: "Feature" as const,
        geometry: { type: "Point" as const, coordinates: [m.lon as number, m.lat as number] },
        properties: {
          municipality_id: m.municipality_id,
          score,
          scored: m.final_score != null,
          color: colorOf(m),
          // Only dim when an explicit province filter is active — a null
          // filter means every dot renders normally.
          inProvince: province == null || m.province === province,
        },
      };
    });
  return { type: "FeatureCollection" as const, features };
}

// `selectedId` and `compareIds` are part of MapPaneProps for parity with
// the shared map data flow (page.tsx passes the same state to MapOverlay),
// but are unused here: selection rings and compare rings are rendered by
// Task 3's MapOverlay, not by MapPane's GL layers.
export default function MapPane({ municipalities, province, onSelect, mapRef }: MapPaneProps) {
  const plottable = useMemo(
    () => municipalities.filter((m) => m.lat != null && m.lon != null),
    [municipalities]
  );
  const data = useMemo(
    () => toFeatureCollection(municipalities, province),
    [municipalities, province]
  );

  const center = plottable.length
    ? {
        lat: plottable.reduce((s, m) => s + (m.lat as number), 0) / plottable.length,
        lon: plottable.reduce((s, m) => s + (m.lon as number), 0) / plottable.length,
      }
    : { lat: 12.5, lon: 122.5 };

  function handleClick(e: MapLayerMouseEvent) {
    const feature = e.features?.[0];
    const id = feature?.properties?.municipality_id;
    if (typeof id === "number") onSelect(id);
  }

  function handleLoad(e: MapLibreEvent) {
    mapRef.current = e.target;
  }

  return (
    <Map
      initialViewState={{ longitude: center.lon, latitude: center.lat, zoom: 6 }}
      style={{ width: "100%", height: "100%" }}
      mapStyle={mapStyle}
      interactiveLayerIds={[MUNICIPALITY_LAYER_ID]}
      onClick={handleClick}
      onLoad={handleLoad}
    >
      <Source id="municipalities" type="geojson" data={data}>
        <Layer
          id={MUNICIPALITY_LAYER_ID}
          type="circle"
          paint={{
            "circle-radius": ["+", 3.5, ["*", ["get", "score"], 5.5]],
            "circle-color": [
              "case",
              ["get", "inProvince"],
              ["get", "color"],
              "#9b9891",
            ],
            "circle-opacity": [
              "case",
              ["get", "inProvince"],
              ["case", ["==", ["get", "scored"], true], 0.8, 0.45],
              0.25,
            ],
            "circle-stroke-width": 1,
            "circle-stroke-color": [
              "case",
              ["get", "inProvince"],
              ["get", "color"],
              "#9b9891",
            ],
          }}
        />
      </Source>
    </Map>
  );
}
