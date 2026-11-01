'use client';

/**
 * Leaflet surface shared by Field Diagnostics and Field Map.
 *
 * Leaflet touches `window` on import, so this module is loaded through
 * `MapCanvasLazy.tsx` with `ssr: false`. Everything imperative — layer swap,
 * polygon redraw, vertex capture — lives against one persistent map instance so
 * React re-renders never tear down the user's zoom level.
 */

import L from "leaflet";
import { useEffect, useRef } from "react";

import type { BasemapKey } from "./basemaps";
import type { GeoJSONPolygon } from "@/lib/types";

function tileLayer(key: BasemapKey): L.TileLayer {
  switch (key) {
    case "imagery":
      return L.tileLayer(
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
        { attribution: "Tiles © Esri — Source: Esri, Maxar, Earthstar Geographics", maxZoom: 19 },
      );
    case "imagery-labels":
      return L.tileLayer(
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
        { attribution: "Tiles © Esri", maxZoom: 19 },
      );
    case "streets":
      return L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "© OpenStreetMap contributors",
        maxZoom: 19,
      });
    case "light":
    default:
      return L.tileLayer(
        "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png",
        { attribution: "© OpenStreetMap · © CARTO", maxZoom: 20 },
      );
  }
}

/** Esri's separate label reference layer, stacked only where asked for. */
function labelLayer(): L.TileLayer {
  return L.tileLayer(
    "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",
    { maxZoom: 19, pane: "overlayPane" },
  );
}

function ringCentroid(ring: number[][]): [number, number] {
  const sum = ring.reduce(
    (acc, point) => [acc[0] + point[0], acc[1] + point[1]],
    [0, 0],
  );
  return [sum[1] / ring.length, sum[0] / ring.length];
}

export interface MapCanvasProps {
  center: [number, number];
  zoom?: number;
  basemap: BasemapKey;
  /** Field boundary to draw. */
  boundary?: GeoJSONPolygon | null;
  /** Vertices being captured live by the caller (draw mode). */
  draft?: [number, number][];
  drawMode?: boolean;
  /** NDVI WMTS tile template from the backend. */
  ndviTileUrl?: string;
  /** Static NDVI render plus the bounds it covers. */
  ndviImageUrl?: string;
  ndviBBox?: [[number, number], [number, number]];
  /** Overrides the auto-generated mean-NDVI badge. */
  badge?: string | null;
  onMapClick?: (latlng: [number, number]) => void;
  className?: string;
}

export function MapCanvas({
  center,
  zoom = 16,
  basemap,
  boundary,
  draft = [],
  drawMode = false,
  ndviTileUrl,
  ndviImageUrl,
  ndviBBox,
  badge,
  onMapClick,
  className = "",
}: MapCanvasProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const baseRef = useRef<L.TileLayer | null>(null);
  const labelsRef = useRef<L.TileLayer | null>(null);
  /** One mutable layer group we clear and refill on every data change. */
  const overlayRef = useRef<L.LayerGroup | null>(null);
  const ndviRef = useRef<L.Layer | null>(null);
  const clickRef = useRef(onMapClick);

  // Keep the latest callback without re-binding Leaflet's click handler.
  clickRef.current = onMapClick;

  /* ── create once ── */
  useEffect(() => {
    if (!hostRef.current || mapRef.current) return;

    const map = L.map(hostRef.current, {
      center,
      zoom,
      zoomControl: true,
      attributionControl: true,
      preferCanvas: true,
    });

    mapRef.current = map;
    overlayRef.current = L.layerGroup().addTo(map);
    map.on("click", (event: L.LeafletMouseEvent) => {
      clickRef.current?.([event.latlng.lat, event.latlng.lng]);
    });

    return () => {
      map.remove();
      mapRef.current = null;
      baseRef.current = null;
      labelsRef.current = null;
      overlayRef.current = null;
      ndviRef.current = null;
    };
    // Intentionally mount-only: `center`/`zoom` are reapplied by their own effect.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ── basemap swap ── */
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    baseRef.current?.remove();
    labelsRef.current?.remove();
    baseRef.current = tileLayer(basemap).addTo(map);
    if (basemap === "imagery-labels") labelsRef.current = labelLayer().addTo(map);
  }, [basemap]);

  /* ── keep the map pointed at the active field ── */
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.setView(center, Math.max(map.getZoom(), zoom), { animate: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [center[0], center[1]]);

  /* ── boundary + draft vertices ── */
  useEffect(() => {
    const group = overlayRef.current;
    if (!group) return;
    group.clearLayers();

    if (boundary?.coordinates?.[0]?.length) {
      const ring = boundary.coordinates[0];
      L.polygon(
        ring.map(([lon, lat]) => [lat, lon] as [number, number]),
        { color: "#15803d", weight: 2, fillColor: "#15803d", fillOpacity: 0.08 },
      ).addTo(group);

      if (!ndviImageUrl && !ndviTileUrl) {
        const [lat, lon] = ringCentroid(ring);
        L.marker([lat, lon], {
          icon: L.divIcon({
            className: "",
            html: `<div style="white-space:nowrap;background:rgba(9,26,16,.82);color:#e9f1e9;padding:5px 10px;border-radius:8px;font:600 11px/1 ui-monospace,monospace;letter-spacing:.04em">FIELD BOUNDARY</div>`,
            iconSize: [110, 24],
            iconAnchor: [55, 12],
          }),
          interactive: false,
        }).addTo(group);
      }
    }

    if (draft.length) {
      const closeable = draft.length > 2;
      L.polyline(draft, {
        color: "#14532d",
        weight: 2,
        dashArray: closeable ? undefined : "6 5",
      }).addTo(group);
      if (closeable) {
        L.polygon(draft, { color: "#14532d", weight: 0, fillColor: "#14532d", fillOpacity: 0.12 }).addTo(group);
      }
      draft.forEach((point, index) => {
        L.circleMarker(point, {
          radius: 5,
          color: "#ffffff",
          weight: 2,
          fillColor: "#14532d",
          fillOpacity: 1,
        })
          .addTo(group as L.LayerGroup)
          .bindTooltip(`Vertex ${index + 1}`, { direction: "top" });
      });
    }
  }, [boundary, draft, ndviImageUrl, ndviTileUrl]);

  /* ── NDVI raster: WMTS tiles, else a georeferenced image overlay ── */
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    ndviRef.current?.remove();
    ndviRef.current = null;

    if (ndviTileUrl) {
      ndviRef.current = L.tileLayer(ndviTileUrl, { opacity: 0.72, maxZoom: 19 }).addTo(map);
    } else if (ndviImageUrl && ndviBBox) {
      ndviRef.current = L.imageOverlay(ndviImageUrl, L.latLngBounds(ndviBBox), {
        opacity: 0.72,
      }).addTo(map);
    }

    if (ndviRef.current && ndviBBox) {
      map.fitBounds(L.latLngBounds(ndviBBox), { padding: [24, 24], maxZoom: 17 });
    }
  }, [ndviTileUrl, ndviImageUrl, ndviBBox]);

  /* ── mean-NDVI badge pinned at the field centre ── */
  useEffect(() => {
    const map = mapRef.current;
    const group = overlayRef.current;
    if (!map || !group || !badge) return;
    const ring = boundary?.coordinates?.[0];
    const target: [number, number] = ring?.length
      ? ringCentroid(ring)
      : [center[0], center[1]];

    L.marker(target, {
      icon: L.divIcon({
        className: "",
        html: `<div style="white-space:nowrap;background:#14532d;color:#fff;padding:6px 11px;border-radius:9px;font:700 12px/1 ui-monospace,monospace;box-shadow:0 8px 18px -10px rgba(20,83,45,.9)">NDVI ${badge}</div>`,
        iconSize: [96, 26],
        iconAnchor: [48, 13],
      }),
      interactive: false,
    }).addTo(group);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [badge]);

  return (
    <div className="relative">
      <div
        ref={hostRef}
        className={className}
        style={{ height: 420 }}
        role="region"
        aria-label="Field map"
      />
      {drawMode && (
        <div className="pointer-events-none absolute inset-x-0 top-3 flex justify-center">
          <span className="pill pointer-events-auto bg-surface/95 backdrop-blur">
            <IconDot />
            Click the map to place boundary vertices
          </span>
        </div>
      )}
    </div>
  );
}

function IconDot() {
  return <span className="live-dot" />;
}
