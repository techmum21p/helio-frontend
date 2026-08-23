import booleanPointInPolygon from "@turf/boolean-point-in-polygon";
import bbox from "@turf/bbox";
import type { Feature, FeatureCollection, Polygon, MultiPolygon } from "geojson";

export type ProvinceFeature = Feature<Polygon | MultiPolygon, { PROVINCE: string }>;
export type ProvinceFeatureCollection = FeatureCollection<Polygon | MultiPolygon, { PROVINCE: string }>;

let cache: ProvinceFeatureCollection | null = null;
let loading: Promise<ProvinceFeatureCollection> | null = null;

export function loadProvinces(): Promise<ProvinceFeatureCollection> {
  if (cache) return Promise.resolve(cache);
  if (!loading) {
    loading = fetch("/ph-provinces.geojson")
      .then((res) => res.json())
      .then((data: ProvinceFeatureCollection) => {
        cache = data;
        return data;
      });
  }
  return loading;
}

/** Point-in-polygon lookup; returns the containing province's name, or null. */
export function findProvinceAt(
  provinces: ProvinceFeatureCollection,
  lon: number,
  lat: number
): string | null {
  const point: Feature<import("geojson").Point> = {
    type: "Feature",
    properties: {},
    geometry: { type: "Point", coordinates: [lon, lat] },
  };
  const hit = provinces.features.find((f) => booleanPointInPolygon(point, f));
  return hit?.properties.PROVINCE ?? null;
}

/** [west, south, east, north] bounds of the province containing (lon, lat), or null. */
export function findProvinceBoundsAt(
  provinces: ProvinceFeatureCollection,
  lon: number,
  lat: number
): [number, number, number, number] | null {
  const point: Feature<import("geojson").Point> = {
    type: "Feature",
    properties: {},
    geometry: { type: "Point", coordinates: [lon, lat] },
  };
  const hit = provinces.features.find((f) => booleanPointInPolygon(point, f));
  return hit ? (bbox(hit) as [number, number, number, number]) : null;
}
