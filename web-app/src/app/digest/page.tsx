'use client';

/**
 * Daily Digest.
 *
 * This is not a computed screen — it renders `GET /api/v1/reports/farm/{id}`,
 * which the backend already assembles as a rollup: farm metadata, the five most
 * recent leaf scans, the latest NDVI record, current weather with active
 * alerts, the newest recommendation and a set of pre-written observation
 * sentences.
 *
 * The page therefore adds layout and provenance, not interpretation. Numbers
 * appear with the source that produced them so a stale NDVI record cannot read
 * as fresh telemetry.
 */

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

import { useApp } from "@/components/AppProvider";
import { Icon } from "@/components/Icon";
import {
  Card,
  EmptyState,
  ErrorNote,
  KeyValue,
  PageHeader,
  Skeleton,
  StatCard,
  ToneBlock,
} from "@/components/ui";
import {
  confidencePctOf,
  diagnosisTitleOf,
  farmNameOf,
  first,
  recommendationsOf,
  severityTone,
  weatherIconKey,
} from "@/lib/normalize";
import type { FarmReport } from "@/lib/types";

function formatTemp(value: unknown): string {
  const n = Number(value);
  return Number.isFinite(n) ? `${Math.round(n)}°C` : "—";
}

export default function DigestPage() {
  const { api, settings, farm, ready, toast } = useApp();
  const [report, setReport] = useState<FarmReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const farmId = settings.selectedFarmId;

  const load = useCallback(async () => {
    if (!ready || !farmId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      setReport(await api.report(farmId));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The report service did not respond.");
      setReport(null);
    } finally {
      setLoading(false);
    }
  }, [api, farmId, ready]);

  useEffect(() => {
    void load();
  }, [load]);

  const ndvi = report?.latestNDVI;
  const ndviMean = ndvi ? Number(first(ndvi.meanNDVI, ndvi.mean_ndvi, 0) ?? 0) : null;
  const ndviStatus = ndvi ? first(ndvi.status, "Unrated") ?? "Unrated" : null;
  const weather = report?.currentWeather;
  const alerts = report?.activeWeatherAlerts ?? [];
  const scans = report?.recentDiseaseAnalyses ?? [];
  const observations = report?.summaryObservations ?? [];
  const crops = report?.cropDetails ?? [];
  const advice = recommendationsOf(report?.latestRecommendation ?? null);

  return (
    <>
      <PageHeader
        title="Daily Digest"
        subtitle={
          report
            ? `${report.farmName ?? (farm ? farmNameOf(farm) : "Field")} · compiled ${report.generatedAt ? new Date(report.generatedAt).toLocaleString("en-IN") : "—"}`
            : "Server-assembled rollup of every reading on this parcel"
        }
      >
        <span className="pill">
          <Icon name="layers" size={12} />
          {report?.reportId ?? "no report id"}
        </span>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={async () => {
            if (navigator.share) {
              try {
                await navigator.share({
                  title: `Smart Harvest — ${report?.farmName ?? "Field report"}`,
                  text: "Field health digest",
                  url: window.location.href,
                });
                toast("Field report shared.", "good");
                return;
              } catch {
                return;
              }
            }
            try {
              await navigator.clipboard.writeText(window.location.href);
              toast("Report link copied.", "good");
            } catch {
              toast("Clipboard access was refused.", "bad");
            }
          }}
          disabled={!report}
        >
          <Icon name="upload" size={15} />
          Share
        </button>
        <button type="button" className="btn btn-primary" onClick={() => window.print()} disabled={!report}>
          <Icon name="download" size={15} />
          Save PDF
        </button>
        <button type="button" className="btn btn-primary" onClick={() => void load()} disabled={loading || !farmId}>
          <Icon name="refresh" size={15} className={loading ? "spin" : undefined} />
          Recompile
        </button>
      </PageHeader>

      {!farmId && ready ? (
        <Card>
          <EmptyState
            icon="pin"
            title="No field selected"
            body="The digest is assembled per parcel. Choose a field in the top bar to compile its report."
          />
        </Card>
      ) : error ? (
        <ErrorNote message={error} />
      ) : loading ? (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
          <Skeleton className="h-[320px] w-full rounded-[14px]" />
          <Skeleton className="h-[320px] w-full rounded-[14px]" />
        </div>
      ) : !report ? (
        <Card>
          <EmptyState icon="calendar" title="Nothing compiled yet" body="Run Recompile to build the report from live sources." />
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
            <StatCard
              icon="satellite"
              label="Latest NDVI"
              value={ndviMean !== null ? ndviMean.toFixed(2) : "—"}
              sub={ndviStatus ?? "No satellite record"}
              tone={ndviMean === null ? "info" : ndviMean >= 0.6 ? "good" : ndviMean >= 0.3 ? "warn" : "bad"}
            />
            <StatCard icon="sun" label="Conditions" value={formatTemp(weather?.temperature)} sub={weather?.condition ?? "No weather snapshot"} tone="warn" />
            <StatCard icon="bug" label="Recent Scans" value={scans.length} sub="Archived leaf analyses" tone={scans.some((s) => !s.is_healthy) ? "warn" : "good"} />
            <StatCard icon="alert" label="Live Advisories" value={alerts.length} sub={alerts.length ? "Act before field work" : "All clear"} tone={alerts.length ? "warn" : "good"} />
          </div>

          <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
            <div className="space-y-5">
              <Card title="Observations" icon="sparkles" meta={`${observations.length} lines`} bodyClassName="card-body space-y-2.5">
                {observations.length === 0 ? (
                  <EmptyState icon="info" title="No observations" body="The compiler found no inputs to summarise for this parcel." />
                ) : (
                  observations.map((line, index) => (
                    <ToneBlock key={index} tone={index === 0 ? "primary" : "info"} icon="chevronRight">
                      {line}
                    </ToneBlock>
                  ))
                )}
              </Card>

              <Card title="Satellite Record" icon="satellite" meta={first(ndvi?.observationDate, ndvi?.createdAt, "—") ?? "—"} bodyClassName="card-body">
                {!ndvi ? (
                  <EmptyState
                    icon="satellite"
                    title="No NDVI on file"
                    body="This parcel has not been analysed yet. Run Field Diagnostics to store a record the compiler can pick up."
                    action={
                      <Link href="/" className="btn btn-primary">
                        <Icon name="target" size={15} />
                        Open Field Diagnostics
                      </Link>
                    }
                  />
                ) : (
                  <>
                    <KeyValue label="Mean NDVI" value={ndviMean?.toFixed(3) ?? "—"} />
                    <KeyValue label="Status" value={String(ndviStatus)} mono={false} />
                    <KeyValue label="Observation" value={String(first(ndvi.observationDate, ndvi.createdAt, "—"))} />
                    <KeyValue label="Cloud cover" value={ndvi.cloudCoverage !== undefined ? `${ndvi.cloudCoverage}%` : "—"} />
                    <KeyValue label="Scenes" value={ndvi.imageCount !== undefined ? String(ndvi.imageCount) : "—"} />
                  </>
                )}
              </Card>

              <Card title="Latest Leaf Scans" icon="camera" meta={`${scans.length} of 5 shown`} bodyClassName="p-0">
                {scans.length === 0 ? (
                  <p className="px-4 py-6 text-center text-[12.5px] text-muted">
                    No leaf analysis has been recorded against this field.
                  </p>
                ) : (
                  <ul>
                    {scans.map((scan, index) => {
                      const tone = scan.is_healthy ? "good" : severityTone(scan.severity);
                      return (
                        <li key={scan.analysisId ?? index} className="alert-row" data-read={scan.is_healthy === true}>
                          <span
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px]"
                            style={{
                              background: `color-mix(in srgb, var(--${tone}) 12%, transparent)`,
                              color: `var(--${tone})`,
                            }}
                          >
                            <Icon name={scan.is_healthy ? "sprout" : "bug"} size={15} />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[13px] font-semibold text-ink">{diagnosisTitleOf(scan)}</p>
                            <p className="mt-0.5 text-[11.5px] text-muted">
                              {scan.crop ?? "Unknown crop"} · {scan.severity ?? "unrated"} severity
                            </p>
                          </div>
                          <span className="shrink-0 font-mono text-[11.5px] tabular-nums text-muted">
                            {confidencePctOf(scan).toFixed(0)}%
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </Card>
            </div>

            <div className="space-y-5">
              <Card title="Parcel Identity" icon="pin" meta={report.location ?? "—"} bodyClassName="card-body">
                <KeyValue label="Field" value={report.farmName ?? (farm ? farmNameOf(farm) : "—")} mono={false} />
                <KeyValue label="Crop" value={report.cropType ?? "—"} mono={false} />
                <KeyValue label="Recorded area" value={`${Number(report.area ?? 0).toFixed(2)} ha`} />
                <KeyValue label="Coordinates" value={`${report.farmDetails?.latitude ?? "—"}, ${report.farmDetails?.longitude ?? "—"}`} />
                <KeyValue label="Sown" value={report.farmDetails?.sowingDate ?? "—"} />
                <KeyValue label="Expected harvest" value={report.farmDetails?.expectedHarvestDate ?? "—"} />
              </Card>

              <Card title="Weather at Compile Time" icon="cloud" meta={weather?.time ?? "—"} bodyClassName="card-body space-y-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-warn-tint text-warn">
                    <Icon name={weatherIconKey(weather?.icon, weather?.condition)} size={20} />
                  </span>
                  <span>
                    <span className="block font-display text-[20px] font-semibold leading-none text-ink tabular-nums">
                      {formatTemp(weather?.temperature)}
                    </span>
                    <span className="mt-1 block text-[12px] text-muted">{weather?.condition ?? "No condition reported"}</span>
                  </span>
                </div>
                <KeyValue label="Humidity" value={weather?.humidity !== undefined ? `${Math.round(Number(weather.humidity))}%` : "—"} />
                <KeyValue label="Wind" value={weather?.windSpeed !== undefined ? `${weather.windSpeed} km/h` : "—"} />
                {alerts.length > 0 && (
                  <div className="space-y-2 pt-1">
                    {alerts.map((alert, index) => (
                      <ToneBlock key={index} tone={severityTone(alert.severity)} title={alert.title ?? alert.type ?? "Advisory"}>
                        {alert.message}
                      </ToneBlock>
                    ))}
                  </div>
                )}
              </Card>

              <Card title="Standing Advice" icon="chart" meta={`${advice.length} tracks`} bodyClassName="card-body space-y-2.5">
                {advice.length === 0 ? (
                  <p className="text-[12.5px] leading-relaxed text-muted">
                    No recommendation has been stored for this parcel yet.
                  </p>
                ) : (
                  advice.map((row) => (
                    <div key={row.label}>
                      <div className="tl mb-1">{row.label}</div>
                      <p className="text-[12.5px] leading-relaxed text-ink-soft">{row.text}</p>
                    </div>
                  ))
                )}
              </Card>

              {crops.length > 0 && (
                <Card title="Crop Entries" icon="sprout" meta={`${crops.length} planted`} bodyClassName="p-0">
                  <ul>
                    {crops.map((crop, index) => (
                      <li key={crop.cropId ?? index} className="alert-row" data-read={false}>
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-primary-tint text-primary">
                          <Icon name="sprout" size={15} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13px] font-semibold text-ink">
                            {crop.cropName ?? crop.cropType ?? "Unnamed entry"}
                          </p>
                          <p className="mt-0.5 text-[11.5px] text-muted">
                            {crop.growthStage ?? "—"} · sown {crop.sowingDate ?? "—"}
                          </p>
                        </div>
                        <span className="shrink-0 font-mono text-[11px] text-faint">
                          {crop.variety ?? ""}
                        </span>
                      </li>
                    ))}
                  </ul>
                </Card>
              )}

              <button
                type="button"
                className="btn btn-ghost w-full"
                onClick={async () => {
                  if (!report?.reportId) {
                    toast("This compile returned no report id to reference.", "warn");
                    return;
                  }
                  try {
                    await navigator.clipboard.writeText(report.reportId);
                    toast(`Copied ${report.reportId} — the backend recompiles it on demand.`, "good");
                  } catch {
                    toast("Clipboard access was refused by the browser.", "bad");
                  }
                }}
              >
                <Icon name="download" size={15} />
                Reference this digest
              </button>
            </div>
          </div>
        </>
      )}
    </>
  );
}
