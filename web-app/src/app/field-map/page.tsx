'use client';

/**
 * Field Map — boundary capture.
 *
 * The polygon is drawn vertex by vertex in the browser, then handed to
 * `POST /api/v1/farms/boundary`, which recomputes geodesic area and perimeter
 * with Shapely/PyProj on the WGS84 ellipsoid. Area is therefore always read
 * back from the server rather than estimated locally, so the number the farmer
 * sees is the number that got stored.
 */

import { useCallback, useEffect, useState } from "react";

import { useApp } from "@/components/AppProvider";
import { Icon } from "@/components/Icon";
import { BASEMAPS, type BasemapKey } from "@/components/basemaps";
import { MapCanvasLazy } from "@/components/MapCanvasLazy";
import {
  Card,
  EmptyState,
  ErrorNote,
  KeyValue,
  PageHeader,
  Skeleton,
  StatCard,
} from "@/components/ui";
import { farmAreaOf, farmCropOf, farmIdOf, farmNameOf, ringToLatLngs } from "@/lib/normalize";
import type { BoundaryRecord, GeoJSONPolygon } from "@/lib/types";

export default function FieldMapPage() {
  const { api, settings, farm, farms, toast, ready, selectFarm } = useApp();
  const [basemap, setBasemap] = useState<BasemapKey>("imagery-labels");
  const [boundary, setBoundary] = useState<GeoJSONPolygon | null>(null);
  const [record, setRecord] = useState<BoundaryRecord | null>(null);
  const [draft, setDraft] = useState<[number, number][]>([]);
  const [drawing, setDrawing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [crop, setCrop] = useState("");

  const farmId = settings.selectedFarmId;
  const center: [number, number] = [
    farm?.latitude ?? record?.geometry?.coordinates?.[0]?.[0]?.[1] ?? settings.lat,
    farm?.longitude ?? record?.geometry?.coordinates?.[0]?.[0]?.[0] ?? settings.lon,
  ];

  /* Prefill the metadata inputs from the active field. */
  useEffect(() => {
    if (!farm) return;
    setName(farmNameOf(farm));
    setCrop(farmCropOf(farm));
  }, [farm]);

  const loadBoundary = useCallback(async () => {
    if (!ready || !farmId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await api.farmBoundary(farmId);
      setRecord(data);
      setBoundary(data.geometry ?? null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not load the field boundary.");
    } finally {
      setLoading(false);
    }
  }, [api, farmId, ready]);

  useEffect(() => {
    setDraft([]);
    setDrawing(false);
    void loadBoundary();
  }, [loadBoundary]);

  function onMapClick(latlng: [number, number]) {
    if (!drawing) return;
    setDraft((prev) => [...prev, latlng]);
  }

  async function save() {
    if (draft.length < 3) {
      toast("A boundary needs at least three vertices.", "warn");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      // GeoJSON rings are closed: the last vertex repeats the first.
      const ring = [...draft, draft[0]!];
      const geometry: GeoJSONPolygon = { type: "Polygon", coordinates: [ring.map(([lat, lon]) => [lon, lat])] };
      const saved = await api.saveBoundary({
        farmId,
        geometry,
        farmName: name.trim() || undefined,
        cropType: crop.trim() || undefined,
      });
      setRecord(saved);
      setBoundary(saved.geometry);
      setDraft([]);
      setDrawing(false);
      toast(
        `Boundary saved — ${saved.area_hectares?.toFixed(3) ?? "?"} ha / ${saved.area_acres?.toFixed(3) ?? "?"} acres.`,
        "good",
      );
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Saving the boundary failed.");
    } finally {
      setSaving(false);
    }
  }

  const draftRing = draft.length ? [...draft, draft[0]!] : [];

  return (
    <>
      <PageHeader
        title="Farm Mapping & Plots"
        subtitle="Trace the cultivated parcel so satellite, weather and soil layers resolve against the right geometry."
      >
        <span className="pill">
          <Icon name="pin" size={12} />
          {farmId ? farmNameOf(farm ?? {}) : "No field selected"}
        </span>
        <button
          type="button"
          className={drawing ? "btn btn-ghost" : "btn btn-primary"}
          onClick={() => {
            setDrawing((on) => !on);
            if (drawing) setDraft([]);
          }}
          disabled={!farmId || saving}
        >
          <Icon name="target" size={15} />
          {drawing ? "Cancel tracing" : "Trace boundary"}
        </button>
        <button
          type="button"
          className="btn btn-primary"
          onClick={save}
          disabled={saving || !drawing || draft.length < 3}
        >
          <Icon name={saving ? "refresh" : "check"} size={15} className={saving ? "spin" : undefined} />
          {saving ? "Computing…" : "Save boundary"}
        </button>
      </PageHeader>

      {!farmId && ready && (
        <div className="mb-5">
          <ErrorNote message="No field is selected. Pick one in the top bar, or create one through the backend farm API." />
        </div>
      )}
      {error && (
        <div className="mb-5">
          <ErrorNote message={error} />
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <Card
          title="Parcel Geometry"
          icon="map"
          meta={
            drawing
              ? `${draft.length} vertex${draft.length === 1 ? "" : "es"} captured`
              : record?.geometry
                ? "Stored boundary"
                : "No boundary"
          }
        >
          <div className="relative">
            {loading ? (
              <Skeleton className="h-[420px] w-full rounded-xl" />
            ) : (
              <MapCanvasLazy
                center={center}
                zoom={17}
                basemap={basemap}
                /* While tracing, show the live draft; otherwise the stored ring. */
                boundary={drawing ? { type: "Polygon", coordinates: [draftRing.map(([lat, lon]) => [lon, lat])] } : boundary}
                draft={drawing ? draft : []}
                drawMode={drawing}
                onMapClick={onMapClick}
                className="overflow-hidden rounded-xl border border-line"
              />
            )}

            <fieldset className="absolute left-11 top-3 z-[1000] rounded-xl border border-line bg-surface/95 p-2 backdrop-blur">
              <legend className="sr-only">Basemap</legend>
              {BASEMAPS.map((option) => (
                <label
                  key={option.key}
                  className="flex cursor-pointer items-center gap-2 rounded-lg px-1.5 py-1 text-[11.5px] text-ink-soft transition-colors hover:bg-sunken"
                  title={option.note}
                >
                  <input
                    type="radio"
                    name="basemap"
                    checked={basemap === option.key}
                    onChange={() => setBasemap(option.key)}
                    className="accent-[var(--primary)]"
                  />
                  {option.label}
                </label>
              ))}
            </fieldset>

            {drawing && draft.length > 0 && (
              <button
                type="button"
                onClick={() => setDraft((prev) => prev.slice(0, -1))}
                className="btn btn-ghost absolute bottom-4 right-4 z-[1000]"
              >
                <Icon name="history" size={14} />
                Undo vertex
              </button>
            )}
          </div>

          {drawing && (
            <p className="mt-3 border-t border-line pt-3 text-[12px] leading-relaxed text-muted">
              Click on the map to drop vertices in order around the parcel. Three or more closes a
              polygon; the area and perimeter are calculated server-side on save, so nothing here is
              an estimate.
            </p>
          )}
        </Card>

        <div className="space-y-5">
          <Card title="Parcel Details" icon="settings" bodyClassName="card-body space-y-3">
            <label className="block">
              <span className="tl mb-1.5 block">Field name</span>
              <input
                className="field"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder={farm ? farmNameOf(farm) : "North Paddy Block"}
              />
            </label>
            <label className="block">
              <span className="tl mb-1.5 block">Crop</span>
              <input
                className="field"
                value={crop}
                onChange={(event) => setCrop(event.target.value)}
                placeholder={farm ? farmCropOf(farm) : "Rice (Paddy)"}
              />
            </label>
            <p className="text-[11.5px] leading-relaxed text-faint">
              These labels are written onto the boundary record the satellite layer reads back.
            </p>
          </Card>

          <Card title="Geodesic Measurements" icon="scale" meta={record?.status === "saved" ? "Saved" : "Reference"}>
            {!record?.geometry ? (
              <EmptyState
                icon="map"
                title="Nothing measured yet"
                body="Trace the parcel and save it to get ellipsoidal area and perimeter."
              />
            ) : (
              <>
                <KeyValue label="Area" value={`${(record.area_hectares ?? 0).toFixed(3)} ha`} />
                <KeyValue label="Area (acres)" value={`${(record.area_acres ?? 0).toFixed(3)} ac`} />
                <KeyValue label="Perimeter" value={`${Math.round(record.perimeter_meters ?? 0)} m`} />
                <KeyValue label="Vertices" value={`${ringToLatLngs(record.geometry.coordinates[0] ?? []).length}`} />
                <KeyValue label="Centre" value={`${center[0].toFixed(4)}, ${center[1].toFixed(4)}`} />
              </>
            )}
          </Card>
        </div>
      </div>

      <div className="mt-5">
        <Card title="Registered Plots" icon="layers" meta={`${farms.length} on this account`} bodyClassName="p-0">
          <ul>
            {farms.map((item) => {
              const id = farmIdOf(item);
              return (
                <li key={id} className="border-b border-line last:border-0">
                  <button
                    type="button"
                    onClick={() => selectFarm(id)}
                    className="listrow"
                    data-active={id === settings.selectedFarmId}
                  >
                    <span className="listrow-dot" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-display text-[13.5px] font-semibold text-ink">
                        {farmNameOf(item)}
                      </span>
                      <span className="mt-0.5 block truncate font-mono text-[11px] text-muted">
                        {id} · {item.location ?? "—"}
                      </span>
                    </span>
                    <span className="shrink-0 font-mono text-[11.5px] text-muted">
                      {item.boundary ? "boundary on file" : "no boundary"}
                    </span>
                    <span className="shrink-0 font-mono text-[12px] font-semibold tabular-nums text-ink">
                      {farmAreaOf(item).toFixed(1)} ha
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </Card>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3.5 sm:grid-cols-4">
        <StatCard icon="map" label="Plots" value={farms.length} sub="On this account" />
        <StatCard icon="target" label="Traced Area" value={record?.area_hectares ? `${record.area_hectares.toFixed(2)} ha` : "—"} sub="Selected parcel" tone="info" />
        <StatCard icon="layers" label="Boundary Vertexes" value={record?.geometry?.coordinates?.[0]?.length ? ringToLatLngs(record.geometry.coordinates[0]).length : 0} sub="Closed ring" />
        <StatCard icon="scale" label="Perimeter" value={record?.perimeter_meters ? `${Math.round(record.perimeter_meters)} m` : "—"} sub="Ellipsoidal" tone="warn" />
      </div>
    </>
  );
}
