'use client';

/**
 * Live Sensors — soil and microclimate telemetry.
 *
 * `GET /api/v1/iot/latest` returns a bare object (no `{success,data}`
 * envelope) with snake_case keys, which is why the client unwraps
 * conditionally and `lib/normalize.ts` exists at all.
 *
 * The readings are model-derived: the IoT service computes them from live
 * OpenWeather data through agronomic baselines rather than from hardware, so
 * the panel labels the source exactly as the backend reports it instead of
 * implying a physical probe.
 */

import { useCallback, useEffect, useState } from "react";

import { useApp } from "@/components/AppProvider";
import { Icon } from "@/components/Icon";
import { Sparkline, type SparkPoint } from "@/components/Sparkline";
import {
  Card,
  EmptyState,
  ErrorNote,
  KeyValue,
  Meter,
  PageHeader,
  Segmented,
  Skeleton,
  StatCard,
  ToneBlock,
} from "@/components/ui";
import { farmNameOf, stampText } from "@/lib/normalize";
import type { SoilReading } from "@/lib/types";

const WINDOWS = [
  { value: "24", label: "24H" },
  { value: "48", label: "48H" },
  { value: "72", label: "72H" },
] as const;

/** Agronomic bands, so a bare number turns into a decision. */
function moistureTone(pct: number): "good" | "warn" | "bad" {
  if (pct >= 35 && pct <= 60) return "good";
  if (pct >= 25 && pct < 35) return "warn";
  return "bad";
}

function phTone(ph: number): "good" | "warn" | "bad" {
  if (ph >= 6 && ph <= 7.5) return "good";
  if (ph >= 5.5 && ph < 6) return "warn";
  if (ph > 7.5 && ph <= 8.2) return "warn";
  return "bad";
}

/** The IoT service tags each advisory `ok` / `warn` / `danger`. */
function advisoryTone(type?: string): "good" | "warn" | "bad" {
  const s = (type ?? "").toLowerCase();
  if (s.includes("danger") || s.includes("critical") || s.includes("error")) return "bad";
  if (s.includes("warn") || s.includes("caution") || s.includes("low") || s.includes("high")) return "warn";
  return "good";
}

function toSeries(readings: SoilReading[], pick: (r: SoilReading) => number | undefined, span: number): SparkPoint[] {
  const step = Math.max(1, Math.floor(readings.length / span));
  return readings
    .filter((_, index) => index % step === 0)
    .map((reading) => ({
      label: stampText(reading.timestamp ?? Date.now(), "clock"),
      value: pick(reading) ?? 0,
    }));
}

export default function SensorsPage() {
  const { api, settings, farm, ready } = useApp();
  const [latest, setLatest] = useState<SoilReading | null>(null);
  const [history, setHistory] = useState<SoilReading[]>([]);
  const [hours, setHours] = useState<(typeof WINDOWS)[number]["value"]>("24");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const lat = farm?.latitude ?? settings.lat;
  const lon = farm?.longitude ?? settings.lon;

  const load = useCallback(async () => {
    if (!ready) return;
    setLoading(true);
    setError(null);
    try {
      const [reading, series] = await Promise.all([api.soil(lat, lon), api.soilHistory(lat, lon, Number(hours))]);
      setLatest(reading);
      setHistory(series);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Sensor service unreachable.");
      setLatest(null);
      setHistory([]);
    } finally {
      setLoading(false);
    }
  }, [api, hours, lat, lon, ready]);

  useEffect(() => {
    void load();
  }, [load]);

  const moisture = latest?.soil_moisture_pct;
  const ph = latest?.soil_ph;
  const nitrogen = latest?.soil_nitrogen_ppm;

  return (
    <>
      <PageHeader
        title="Soil & IoT Sensors"
        subtitle={`${farm ? farmNameOf(farm) : settings.locationName} · model-derived probe at ${lat.toFixed(4)}, ${lon.toFixed(4)}`}
      >
        <Segmented value={hours} options={WINDOWS.map((w) => ({ value: w.value, label: w.label }))} onChange={setHours} />
        <button type="button" className="btn btn-ghost" onClick={() => void load()} disabled={loading}>
          <Icon name="refresh" size={15} className={loading ? "spin" : undefined} />
          Poll
        </button>
      </PageHeader>

      {error && (
        <div className="mb-5">
          <ErrorNote message={error} />
        </div>
      )}

      {loading && !latest ? (
        <div className="grid gap-3.5 sm:grid-cols-3 xl:grid-cols-6">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-[132px] w-full rounded-[14px]" />
          ))}
        </div>
      ) : !latest ? (
        <Card>
          <EmptyState
            icon="pulse"
            title="No telemetry"
            body="The IoT service did not answer for these coordinates. Check the backend URL in Settings."
          />
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 xl:grid-cols-6">
            <StatCard
              icon="droplet"
              label="Soil Moisture"
              value={moisture !== undefined ? `${moisture}%` : "—"}
              sub="Volumetric, 10 cm"
              tone={moisture !== undefined ? moistureTone(moisture) : "info"}
            />
            <StatCard
              icon="thermometer"
              label="Soil Temp"
              value={latest.soil_temp_c !== undefined ? `${latest.soil_temp_c}°C` : "—"}
              sub="At 10 cm depth"
              tone="warn"
            />
            <StatCard
              icon="flask"
              label="Soil pH"
              value={ph !== undefined ? ph.toFixed(1) : "—"}
              sub={ph !== undefined ? (phTone(ph) === "good" ? "Optimal band" : "Out of range") : "—"}
              tone={ph !== undefined ? phTone(ph) : "info"}
            />
            <StatCard
              icon="cloud"
              label="Air Humidity"
              value={latest.air_humidity_pct !== undefined ? `${latest.air_humidity_pct}%` : "—"}
              sub="Ambient RH"
              tone="info"
            />
            <StatCard
              icon="sun"
              label="Air Temp"
              value={latest.air_temp_c !== undefined ? `${latest.air_temp_c}°C` : "—"}
              sub="Canopy level"
            />
            <StatCard
              icon="sprout"
              label="Nitrogen"
              value={nitrogen !== undefined ? `${nitrogen} ppm` : "—"}
              sub={
                latest.soil_potassium_ppm !== undefined
                  ? `P ${latest.soil_phosphorus_ppm ?? "—"} · K ${latest.soil_potassium_ppm}`
                  : "Available N"
              }
              tone={nitrogen !== undefined && nitrogen < 40 ? "warn" : "good"}
            />
          </div>

          <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
            <div className="space-y-5">
              <Card
                title="Moisture Trace"
                icon="droplet"
                meta={`last ${hours} hours · ${history.length} readings`}
                bodyClassName="card-body"
              >
                {history.length < 2 ? (
                  <EmptyState icon="chart" title="Not enough points" body="The history window returned fewer than two readings." />
                ) : (
                  <Sparkline
                    points={toSeries(history, (r) => r.soil_moisture_pct, 12)}
                    tone="info"
                    unit="%"
                  />
                )}
              </Card>

              <Card title="Thermal Trace" icon="thermometer" meta="soil at 10 cm vs ambient air" bodyClassName="card-body">
                {history.length < 2 ? (
                  <EmptyState icon="chart" title="Not enough points" body="No temperature history for this window." />
                ) : (
                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <div className="tl mb-2">Soil temperature</div>
                      <Sparkline points={toSeries(history, (r) => r.soil_temp_c, 10)} tone="warn" unit="°C" />
                    </div>
                    <div>
                      <div className="tl mb-2">Air temperature</div>
                      <Sparkline points={toSeries(history, (r) => r.air_temp_c, 10)} tone="primary" unit="°C" />
                    </div>
                  </div>
                )}
              </Card>
            </div>

            <div className="space-y-5">
              <Card title="Root-Zone Balance" icon="gauge" bodyClassName="card-body space-y-4">
                {moisture !== undefined && (
                  <Meter
                    label="Available water"
                    value={`${moisture}%`}
                    percent={moisture}
                    tone={moistureTone(moisture)}
                  />
                )}
                {ph !== undefined && (
                  <Meter label="pH suitability" value={ph.toFixed(1)} percent={(ph / 14) * 100} tone={phTone(ph)} />
                )}
                {nitrogen !== undefined && (
                  <Meter label="Nitrogen" value={`${nitrogen} ppm`} percent={Math.min(100, nitrogen)} tone={nitrogen < 40 ? "warn" : "good"} />
                )}
                <KeyValue label="Read at" value={stampText(latest.timestamp)} />
                <KeyValue label="Weather basis" value={latest.weather_condition ?? "—"} mono={false} />
                <KeyValue
                  label="Rain (last hour)"
                  value={latest.rainfall_last_hour_mm !== undefined ? `${latest.rainfall_last_hour_mm} mm` : "—"}
                />
                <KeyValue label="Provenance" value={latest.source ?? "model"} mono={false} />
              </Card>

              <Card title="Agronomic Advisories" icon="shield" meta={`${latest.advisories?.length ?? 0} active`} bodyClassName="card-body space-y-2.5">
                {!latest.advisories?.length ? (
                  <ToneBlock tone="good" icon="checkCircle" title="No constraints">
                    Every measured parameter sits inside the optimal band for this crop stage.
                  </ToneBlock>
                ) : (
                  latest.advisories.map((advisory, index) => (
                    /* Advisory is an object ({type,title,message}); render its
                     * fields, never the object itself. */
                    <ToneBlock
                      key={index}
                      tone={advisoryTone(advisory.type)}
                      icon={advisoryTone(advisory.type) === "good" ? "checkCircle" : "info"}
                      title={advisory.title ?? "Advisory"}
                    >
                      {advisory.message ?? "No detail supplied."}
                    </ToneBlock>
                  ))
                )}
              </Card>
            </div>
          </div>

          <div className="mt-5">
            <Card title="Reading Ledger" icon="history" meta={`${history.length} rows`} bodyClassName="p-0">
              {history.length === 0 ? (
                <p className="px-4 py-6 text-center text-[12.5px] text-muted">No history for this window.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="ledger">
                    <thead>
                      <tr>
                        <th>Time</th>
                        <th>Moisture</th>
                        <th>Soil °C</th>
                        <th>Air °C</th>
                        <th>RH</th>
                        <th>pH</th>
                        <th>N ppm</th>
                      </tr>
                    </thead>
                    <tbody>
                      {history
                        .slice()
                        .reverse()
                        .slice(0, 24)
                        .map((row, index) => (
                          <tr key={row.timestamp ?? index}>
                            <td className="text-ink-soft">
                              {stampText(row.timestamp, "datetime24")}
                            </td>
                            <td>{row.soil_moisture_pct ?? "—"}</td>
                            <td>{row.soil_temp_c ?? "—"}</td>
                            <td>{row.air_temp_c ?? "—"}</td>
                            <td>{row.air_humidity_pct ?? "—"}</td>
                            <td>{row.soil_ph ?? "—"}</td>
                            <td>{row.soil_nitrogen_ppm ?? "—"}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          </div>

          <p className="mt-4 text-[11.5px] leading-relaxed text-faint">
            Values carry the source label <strong className="text-muted">{latest.source ?? "model"}</strong>: the
            backend derives them from live weather through agronomic baselines, so treat them as a
            well-informed estimate rather than a probe reading unless physical sensors are registered.
          </p>
        </>
      )}
    </>
  );
}
