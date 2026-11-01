'use client';

/**
 * Field Diagnostics — Satellite NDVI Telemetry.
 *
 * The landing screen of the adopted interface: a Sentinel-2 vegetation render
 * over the active field, a stress breakdown beside it, and the acquisition
 * metadata underneath.
 *
 * Analysis is pull-only. The panel starts in a defined empty state rather than
 * auto-firing a request, because NDVI runs are the most expensive call the
 * backend makes and the farmer chooses which field to spend them on.
 */

import { useEffect, useState } from "react";

import { useApp } from "@/components/AppProvider";
import { Icon } from "@/components/Icon";
import { BASEMAPS, type BasemapKey } from "@/components/basemaps";
import { MapCanvasLazy } from "@/components/MapCanvasLazy";
import { TimeseriesChart } from "@/components/TimeseriesChart";
import {
  Card,
  EmptyState,
  ErrorNote,
  Meter,
  PageHeader,
  Segmented,
  StatCard,
} from "@/components/ui";
import { meanNdviOf, sourceLabelOf, statusOf } from "@/lib/normalize";
import type { NdviAnalysis, NdviTimeseriesPoint } from "@/lib/types";
import type { NdviSource } from "@/components/AppProvider";

const SOURCE_OPTIONS: { value: NdviSource; label: string }[] = [
  { value: "auto", label: "AUTO" },
  { value: "gee", label: "GEE" },
  { value: "agro", label: "AGRO" },
];

function stressTone(percent: number): "good" | "warn" | "bad" {
  if (percent >= 60) return "good";
  if (percent >= 25) return "warn";
  return "bad";
}

export default function FieldDiagnosticsPage() {
  const { api, settings, update, farm, ready, toast, t } = useApp();
  const [basemap, setBasemap] = useState<BasemapKey>("imagery");
  const [analysis, setAnalysis] = useState<NdviAnalysis | null>(null);
  const [timeseries, setTimeseries] = useState<NdviTimeseriesPoint[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const center: [number, number] = [farm?.latitude ?? settings.lat, farm?.longitude ?? settings.lon];

  /* Drop back to the empty state when the farmer switches fields. */
  useEffect(() => {
    setAnalysis(null);
    setTimeseries([]);
    setError(null);
  }, [settings.selectedFarmId]);

  async function analyze() {
    if (!settings.selectedFarmId) {
      toast("Register a field first — Settings → backend URL, then Field Map.", "warn");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const result = await api.analyzeNdvi(settings.selectedFarmId, settings.ndviSource);
      setAnalysis(result);
      const source = sourceLabelOf(result.dataSource);
      toast(`NDVI analysis complete: ${statusOf(result)} (${source.label})`, "good");

      // Time-series is supplementary; never fail the main panel for it.
      try {
        setTimeseries(await api.ndviTimeseries(settings.selectedFarmId));
      } catch {
        setTimeseries([]);
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "NDVI analysis failed.");
      setAnalysis(null);
    } finally {
      setLoading(false);
    }
  }

  const mean = analysis ? meanNdviOf(analysis) : null;
  const healthy = analysis?.healthyPercent ?? null;
  const moderate = analysis?.moderatePercent ?? null;
  const stress = analysis?.stressPercent ?? null;
  const source = sourceLabelOf(analysis?.dataSource);

  return (
    <>
      <PageHeader
        title={t("ndvi.title")}
        subtitle="Sentinel-2 Multi-Spectral Scanner · 10 m resolution"
      >
        <Segmented
          value={settings.ndviSource}
          options={SOURCE_OPTIONS}
          onChange={(value) => update({ ndviSource: value })}
        />
        <span className="pill" title="Active imagery source">
          DATA: {settings.ndviSource.toUpperCase()}
        </span>
        <button type="button" className="btn btn-primary" onClick={analyze} disabled={loading}>
          <Icon name={loading ? "refresh" : "satellite"} size={15} className={loading ? "spin" : undefined} />
          {loading ? "Analyzing…" : t("ndvi.analyzeBtn")}
        </button>
      </PageHeader>

      {error && (
        <div className="mb-5">
          <ErrorNote message={error} />
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <Card
          title="Vegetation Index Map"
          icon="map"
          meta={analysis?.observationDate ? `Sentinel-2 · ${analysis.observationDate}` : "Sentinel-2 · awaiting scan"}
        >
          <div className="relative">
            <MapCanvasLazy
              center={center}
              zoom={farm?.boundary ? 17 : 13}
              basemap={basemap}
              boundary={farm?.boundary}
              ndviTileUrl={analysis?.tileUrls?.ndvi}
              ndviImageUrl={analysis?.imageUrls?.ndvi}
              ndviBBox={analysis?.bbox}
              badge={mean !== null ? mean.toFixed(2) : null}
              className="overflow-hidden rounded-xl border border-line"
            />

            {!analysis && !loading && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6">
                <div className="pointer-events-auto max-w-[340px] rounded-xl border border-line bg-surface/95 px-5 py-4 text-center backdrop-blur">
                  <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-inset text-muted">
                    <Icon name="satellite" size={18} />
                  </div>
                  <h3 className="font-display text-[14px] font-semibold text-ink">Satellite Map</h3>
                  <p className="mt-1 text-[12px] leading-relaxed text-muted">
                    Run <strong className="text-ink">Analyze NDVI</strong> to load Sentinel-2
                    imagery for this field boundary.
                  </p>
                </div>
              </div>
            )}

            {/* Basemap picker, floating over the map as in the reference layout. */}
            <fieldset className="absolute left-11 top-3 rounded-xl border border-line bg-surface/95 p-2 backdrop-blur">
              <legend className="sr-only">Basemap</legend>
              {BASEMAPS.map((option) => (
                <label
                  key={option.key}
                  className="flex cursor-pointer items-center gap-2 rounded-lg px-1.5 py-1 text-[11.5px] text-ink-soft transition-colors hover:bg-sunken"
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
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line pt-3">
            <Legend color="var(--good)" label="Dense canopy (>0.6)" />
            <Legend color="var(--warn)" label="Moderate (0.3–0.6)" />
            <Legend color="var(--bad)" label="Crop stress (<0.3)" />
            {analysis?.zones && analysis.zones.length > 0 && (
              <span className="ml-auto card-meta">
                {analysis.zones.map((zone) => `${zone.label} ${zone.percentage}%`).join(" · ")}
              </span>
            )}
          </div>
        </Card>

        <Card title="Field Stress Analytics" icon="pulse" bodyClassName="card-body space-y-4">
          {mean === null ? (
            <EmptyState
              icon="chart"
              title="No telemetry yet"
              body="Stress meters populate from the Sentinel-2 bands once a scan completes."
            />
          ) : (
            <>
              <Meter label={t("ndvi.meanNdvi")} value={mean.toFixed(2)} percent={mean * 100} tone={stressTone(mean * 100)} />
              <Meter
                label={t("ndvi.healthyCanopy")}
                value={`${(healthy ?? 0).toFixed(1)}%`}
                percent={healthy ?? 0}
                tone="good"
              />
              <Meter
                label={t("ndvi.moderateStress")}
                value={`${(moderate ?? 0).toFixed(1)}%`}
                percent={moderate ?? 0}
                tone="warn"
              />
              <Meter
                label={t("ndvi.severeStress")}
                value={`${(stress ?? 0).toFixed(1)}%`}
                percent={stress ?? 0}
                tone="bad"
              />

              <div className="pt-1">
                <div className="tl mb-2">{t("ndvi.cropStatus")}</div>
                <div
                  className="rounded-xl border px-3.5 py-3"
                  style={{
                    borderColor: stressTone(stress ?? 0) === "bad" ? "var(--bad)" : "var(--good)",
                    background: stressTone(stress ?? 0) === "bad" ? "var(--bad-tint)" : "var(--good-tint)",
                  }}
                >
                  <p className="flex items-center gap-2 font-display text-[13.5px] font-semibold text-ink">
                    <Icon name={stressTone(stress ?? 0) === "bad" ? "alert" : "sprout"} size={14} />
                    {statusOf(analysis!)}
                  </p>
                  <p className="mt-1 text-[12px] leading-relaxed text-muted">
                    {stressTone(stress ?? 0) === "bad"
                      ? "Investigate the stressed zone flagged on the map before the next irrigation cycle."
                      : "Maintain current irrigation schedule."}
                  </p>
                </div>
              </div>
            </>
          )}
        </Card>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3.5 sm:grid-cols-3 xl:grid-cols-6">
        <StatCard icon="satellite" label="Satellite" value={analysis?.satellite ?? "Sentinel-2"} sub="ESA Copernicus" />
        <StatCard icon="calendar" label="Acquisition Date" value={analysis?.observationDate ?? "—"} sub={analysis ? "Scene captured" : "Awaiting scan"} tone="info" />
        <StatCard icon="target" label="Resolution" value={analysis?.resolution ?? "10 m"} sub="Per pixel" />
        <StatCard
          icon="cloud"
          label="Cloud Cover"
          value={analysis?.cloudCoverage !== undefined ? `${analysis.cloudCoverage.toFixed(1)}%` : "—"}
          sub={analysis ? `${analysis.imageCount ?? 0} scenes composited` : "Analyzing…"}
          tone={analysis && analysis.cloudCoverage && analysis.cloudCoverage > 20 ? "warn" : "good"}
        />
        <StatCard icon="layers" label="Bands Used" value={analysis?.bands ? "B08 & B04" : "B08 & B04"} sub="NIR & Red" tone="info" />
        <StatCard
          icon="wifi"
          label="Data Source"
          value={analysis ? source.label : "Standby"}
          sub={analysis?.dataSource ?? "Run an analysis"}
          tone={analysis ? source.tone : "info"}
        />
      </div>

      {timeseries.length >= 2 && (
        <div className="mt-5">
          <Card
            title="NDVI Trend"
            icon="chart"
            meta={`${timeseries[0].date} → ${timeseries[timeseries.length - 1].date} · ${timeseries.length} observations`}
          >
            <TimeseriesChart data={timeseries} />
          </Card>
        </div>
      )}
    </>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-2 text-[11.5px] text-muted">
      <span className="h-2.5 w-2.5 rounded-full" style={{ background: color }} />
      {label}
    </span>
  );
}
