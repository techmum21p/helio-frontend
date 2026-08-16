import type { StyleSpecification } from "maplibre-gl";

/**
 * Reduced MapLibre style built on the same free Carto vector source the app
 * already used via the Positron basemap
 * (https://basemaps.cartocdn.com/gl/positron-gl-style/style.json). That
 * style's `sources.carto` is a vector source
 * (https://tiles.basemaps.cartocdn.com/vector/carto.streets/v1/tiles.json)
 * with source-layers including `landcover` (fill) and `boundary` (line,
 * `admin_level: 2` = country boundaries). We reference the same source but
 * replace the layers array with a minimal, restyled set matching the
 * design tokens: background, land fill, boundary line only — no labels,
 * roads, POIs, buildings, or admin-boundary fills.
 */
export const MUNICIPALITY_LAYER_ID = "municipalities-circles";

export const mapStyle: StyleSpecification = {
  version: 8,
  name: "Helio Atlas",
  sources: {
    carto: {
      type: "vector",
      url: "https://tiles.basemaps.cartocdn.com/vector/carto.streets/v1/tiles.json",
    },
  },
  layers: [
    {
      // In the OpenMapTiles schema, land IS the background — there is no
      // land polygon layer — so this is the land fill, not water/ground.
      id: "background",
      type: "background",
      paint: { "background-color": "#e3dfd6" },
    },
    {
      id: "land",
      type: "fill",
      source: "carto",
      "source-layer": "landcover",
      paint: { "fill-color": "#e3dfd6" },
    },
    {
      // Real water fill, drawn on top of the land background so the
      // coastline actually shows up.
      id: "water",
      type: "fill",
      source: "carto",
      "source-layer": "water",
      paint: { "fill-color": "#f0eeea" },
    },
    {
      id: "boundary",
      type: "line",
      source: "carto",
      "source-layer": "boundary",
      filter: ["==", "admin_level", 2],
      paint: { "line-color": "#bcb5a8", "line-width": 0.75 },
    },
  ],
};
