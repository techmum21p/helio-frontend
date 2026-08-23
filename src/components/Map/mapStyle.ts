import type { StyleSpecification } from "maplibre-gl";

/**
 * Flat, PH-only basemap: no vector tile source, no other countries, no
 * admin boundary lines. Land is the local `/ph-provinces.geojson` (82
 * province polygons dissolved visually into one flat fill by using a
 * single paint color) — nothing exists outside that geometry, so nothing
 * else can render.
 */
export const MUNICIPALITY_LAYER_ID = "municipalities-circles";
export const MUNICIPALITY_LABEL_LAYER_ID = "municipalities-labels";
export const PROVINCE_FILL_LAYER_ID = "provinces-fill";
export const PROVINCE_LABEL_LAYER_ID = "provinces-labels";

// Below this zoom the country is too dense to label individual
// municipalities legibly, so province names carry the map instead; above
// it, province names give way to municipality names.
export const LABEL_SWITCH_ZOOM = 8;

export const mapStyle: StyleSpecification = {
  version: 8,
  name: "Helio Atlas",
  glyphs: "https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf",
  sources: {
    provinces: {
      type: "geojson",
      data: "/ph-provinces.geojson",
    },
  },
  layers: [
    {
      id: "background",
      type: "background",
      paint: { "background-color": "#f0eeea" },
    },
    {
      id: PROVINCE_FILL_LAYER_ID,
      type: "fill",
      source: "provinces",
      paint: { "fill-color": "#e3dfd6" },
    },
    {
      id: PROVINCE_LABEL_LAYER_ID,
      type: "symbol",
      source: "provinces",
      maxzoom: LABEL_SWITCH_ZOOM,
      layout: {
        "text-field": ["get", "PROVINCE"],
        "text-font": ["Open Sans Semibold"],
        "text-size": 11,
        "text-letter-spacing": 0.02,
      },
      paint: {
        "text-color": "#8a8478",
        "text-halo-color": "#f0eeea",
        "text-halo-width": 1.2,
      },
    },
  ],
};
