/**
 * Basemap catalogue for the Leaflet surfaces.
 *
 * This lives apart from `MapCanvas.tsx` on purpose: importing anything from the
 * map module also imports `leaflet`, which touches `window` at evaluation time
 * and breaks prerendering. Pages that only need the option list read it here,
 * and the map itself stays behind `MapCanvasLazy` with `ssr: false`.
 */

export type BasemapKey = "imagery" | "imagery-labels" | "streets" | "light";

export const BASEMAPS: { key: BasemapKey; label: string; note: string }[] = [
  { key: "imagery", label: "Satellite (Esri)", note: "Best for NDVI overlay" },
  { key: "imagery-labels", label: "Satellite + Labels", note: "Roads and places" },
  { key: "streets", label: "OpenStreetMap", note: "Vector streets" },
  { key: "light", label: "Light Map", note: "Minimal CARTO" },
];
