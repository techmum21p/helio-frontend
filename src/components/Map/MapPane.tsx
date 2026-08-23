"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Map, { Source, Layer, type MapLayerMouseEvent } from "react-map-gl/maplibre";
import type { MapLibreEvent } from "maplibre-gl";
import type { MunicipalitySummary } from "@/lib/types";
import { colorOf } from "@/lib/scoring";
import { mapStyle, MUNICIPALITY_LAYER_ID, MUNICIPALITY_LABEL_LAYER_ID, LABEL_SWITCH_ZOOM } from "./mapStyle";
import { loadProvinces, findProvinceAt, type ProvinceFeatureCollection } from "@/lib/provinces";
import "maplibre-gl/dist/maplibre-gl.css";

export interface MapPaneProps {
  municipalities: MunicipalitySummary[];
  selectedId: number | null;
  compareIds: number[];
  province: string | null;
  onSelect: (id: number) => void;
  onProvinceDetected: (name: string) => void; // fired when a click lands on the map but not on a municipality dot
  mapRef: React.RefObject<import("maplibre-gl").Map | null>; // exposed so MapOverlay can call map.project()
}

const ZOOM_OUT_PROVINCE_CAP = 7;
const TOP_PER_PROVINCE = 3;

function scoreOf(m: MunicipalitySummary): number {
  return m.final_score ?? m.geo_score ?? 0;
}

/**
 * Keeps only the top `TOP_PER_PROVINCE` municipalities per province by
 * score, always keeping the selected/compared municipalities regardless of
 * rank so a live selection never disappears on zoom-out.
 */
function capTopPerProvince(
  municipalities: MunicipalitySummary[],
  selectedId: number | null,
  compareIds: number[]
): MunicipalitySummary[] {
  const sorted = [...municipalities].sort((a, b) => scoreOf(b) - scoreOf(a));
  const counts = new globalThis.Map<string, number>();
  return sorted.filter((m) => {
    if (m.municipality_id === selectedId || compareIds.includes(m.municipality_id)) return true;
    const count = counts.get(m.province) ?? 0;
    if (count >= TOP_PER_PROVINCE) return false;
    counts.set(m.province, count + 1);
    return true;
  });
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
          name: m.name,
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

export default function MapPane({
  municipalities,
  selectedId,
  compareIds,
  province,
  onSelect,
  onProvinceDetected,
  mapRef,
}: MapPaneProps) {
  const plottable = useMemo(
    () => municipalities.filter((m) => m.lat != null && m.lon != null),
    [municipalities]
  );

  const [zoom, setZoom] = useState(6);
  const [loadedMap, setLoadedMap] = useState<import("maplibre-gl").Map | null>(null);
  useEffect(() => {
    if (!loadedMap) return;
    function onZoomEnd() {
      setZoom(loadedMap!.getZoom());
    }
    loadedMap.on("zoomend", onZoomEnd);
    return () => {
      loadedMap.off("zoomend", onZoomEnd);
    };
  }, [loadedMap]);

  const dotSource = useMemo(
    () => (zoom < ZOOM_OUT_PROVINCE_CAP ? capTopPerProvince(municipalities, selectedId, compareIds) : municipalities),
    [municipalities, selectedId, compareIds, zoom]
  );
  const data = useMemo(
    () => toFeatureCollection(dotSource, province),
    [dotSource, province]
  );

  const provincesRef = useRef<ProvinceFeatureCollection | null>(null);
  useEffect(() => {
    loadProvinces().then((fc) => {
      provincesRef.current = fc;
    });
  }, []);

  const center = plottable.length
    ? {
        lat: plottable.reduce((s, m) => s + (m.lat as number), 0) / plottable.length,
        lon: plottable.reduce((s, m) => s + (m.lon as number), 0) / plottable.length,
      }
    : { lat: 12.5, lon: 122.5 };

  function handleClick(e: MapLayerMouseEvent) {
    const feature = e.features?.[0];
    const id = feature?.properties?.municipality_id;
    if (typeof id === "number") {
      onSelect(id);
      return;
    }
    const provinces = provincesRef.current;
    if (!provinces) return;
    const name = findProvinceAt(provinces, e.lngLat.lng, e.lngLat.lat);
    if (name) onProvinceDetected(name);
  }

  function handleLoad(e: MapLibreEvent) {
    mapRef.current = e.target;
    setZoom(e.target.getZoom());
    setLoadedMap(e.target as import("maplibre-gl").Map);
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
        <Layer
          id={MUNICIPALITY_LABEL_LAYER_ID}
          type="symbol"
          minzoom={LABEL_SWITCH_ZOOM}
          layout={{
            "text-field": ["get", "name"],
            "text-font": ["Open Sans Semibold"],
            "text-size": 11,
            "text-variable-anchor": ["top", "bottom", "left", "right"],
            "text-radial-offset": 0.7,
            "text-justify": "auto",
          }}
          paint={{
            "text-color": "#3c3a35",
            "text-halo-color": "#ffffff",
            "text-halo-width": 1.4,
          }}
        />
      </Source>
    </Map>
  );
}
