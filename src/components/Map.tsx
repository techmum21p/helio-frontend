"use client";

import { useMemo } from "react";
import Map, { Source, Layer, type MapLayerMouseEvent } from "react-map-gl/maplibre";
import type { MunicipalitySummary } from "@/lib/types";
import { colorOf } from "@/lib/scoring";
import "maplibre-gl/dist/maplibre-gl.css";

interface Props {
  municipalities: MunicipalitySummary[];
  selectedId: number | null;
  onSelect: (id: number) => void;
}

function toFeatureCollection(municipalities: MunicipalitySummary[]) {
  const features = municipalities
    .filter((m) => m.lat != null && m.lon != null)
    .map((m) => {
      const score = m.final_score ?? m.geo_score ?? 0;
      return {
        type: "Feature" as const,
        geometry: { type: "Point" as const, coordinates: [m.lon as number, m.lat as number] },
        properties: {
          municipality_id: m.municipality_id,
          color: colorOf(m),
          radius: 4 + score * 10,
          opacity: m.final_score != null ? 0.85 : 0.35,
        },
      };
    });
  return { type: "FeatureCollection" as const, features };
}

export default function MunicipalityMap({ municipalities, selectedId, onSelect }: Props) {
  const plottable = useMemo(
    () => municipalities.filter((m) => m.lat != null && m.lon != null),
    [municipalities]
  );
  const data = useMemo(() => toFeatureCollection(municipalities), [municipalities]);

  const center = plottable.length
    ? {
        lat: plottable.reduce((s, m) => s + (m.lat as number), 0) / plottable.length,
        lon: plottable.reduce((s, m) => s + (m.lon as number), 0) / plottable.length,
      }
    : { lat: 12.5, lon: 122.5 };

  const selected =
    selectedId != null ? plottable.find((m) => m.municipality_id === selectedId) : undefined;
  const selectedData = selected
    ? {
        type: "FeatureCollection" as const,
        features: [
          {
            type: "Feature" as const,
            geometry: {
              type: "Point" as const,
              coordinates: [selected.lon as number, selected.lat as number],
            },
            properties: {},
          },
        ],
      }
    : null;

  function handleClick(e: MapLayerMouseEvent) {
    const feature = e.features?.[0];
    const id = feature?.properties?.municipality_id;
    if (typeof id === "number") onSelect(id);
  }

  return (
    <Map
      initialViewState={{ longitude: center.lon, latitude: center.lat, zoom: 6 }}
      style={{ width: "100%", height: 560 }}
      mapStyle="https://basemaps.cartocdn.com/gl/positron-gl-style/style.json"
      interactiveLayerIds={["municipalities-circles"]}
      onClick={handleClick}
    >
      <Source id="municipalities" type="geojson" data={data}>
        <Layer
          id="municipalities-circles"
          type="circle"
          paint={{
            "circle-radius": ["get", "radius"],
            "circle-color": ["get", "color"],
            "circle-opacity": ["get", "opacity"],
            "circle-stroke-width": 1,
            "circle-stroke-color": ["get", "color"],
          }}
        />
      </Source>
      {selectedData && (
        <Source id="selected" type="geojson" data={selectedData}>
          <Layer
            id="selected-halo"
            type="circle"
            paint={{
              "circle-radius": 18,
              "circle-color": "rgba(0,0,0,0)",
              "circle-stroke-width": 3,
              "circle-stroke-color": "#0000ff",
            }}
          />
        </Source>
      )}
    </Map>
  );
}
