'use client';

/**
 * Season & Yield analytics.
 *
 * Three questions, one screen:
*  ── How does this season compare to the last? (`/gee/ndvi/season` — monthly
  NDVI for the same calendar window shifted a year, from GEE when configured)
* ── What will this field yield? (`/yield/predict` — the ridge-regression model
  fed by live NDVI, weather and soil; recording an actual harvest refits it)
* ── What does the crop itself demand? (`/recommendations/crop/...` — the
  per-crop knowledge base) and what is the weather asking today
  (`/weather/advice` — the rules engine).

Everything degrades honestly: each panel carries its own error, so one dead
upstream never blanks the page.
 */

import { useCallback, useEffect, useMemo, useState } from "react";

import { useApp } from "@/components/AppProvider";
import { Icon } from "@/components/Icon";
import { CompareSeasonsChart } from "@/components/CompareSeasonsChart";
import {
  Card,
  EmptyState,
  ErrorNote,
  KeyValue,
  PageHeader,
  Segmented,
  Skeleton,
  StatCard,
  ToneBlock,
} from "@/components/ui";
import { farmNameOf } from "@/lib/normalize";
import type { YieldSeasonRecord } from "@/lib/api";
import type { CropGuidance, NdviTimeseriesPoint, SeasonComparison, WeatherAdvice, YieldBundle } from "@/lib/types";

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const SEVERITY_TONE: Record<string, "good" | "info" | "warn" | "bad"> = {
  success: "good",
  info: "info",
  warning: "warn",
  danger: "bad",
};

export default function SeasonYieldPage() {
  const { api, settings, farm, ready, toast } = useApp();
  const farmId = settings.selectedFarmId;

  const [windowDays, setWindowDays] = useState<"120" | "180" | "365">("180");
  const [season, setSeason] = useState<SeasonComparison | null>(null);
  const [seasonError, setSeasonError] = useState<string | null>(null);
  const [seasonLoading, setSeasonLoading] = useState(true);

  const [yieldData, setYieldData] = useState<YieldBundle | null>(null);
  const [yieldHistory, setYieldHistory] = useState<YieldSeasonRecord[]>([]);
  const [yieldError, setYieldError] = useState<string | null>(null);
  const [yieldLoading, setYieldLoading] = useState(true);
  const [actualDraft, setActualDraft] = useState("");
  const [savingYield, setSavingYield] = useState(false);
  const [marketPrice, setMarketPrice] = useState("2400");
  const [timeseries, setTimeseries] = useState<NdviTimeseriesPoint[]>([]);
  const [timeseriesIndex, setTimeseriesIndex] = useState(0);

  const [guidance, setGuidance] = useState<CropGuidance | null>(null);
  const [advice, setAdvice] = useState<WeatherAdvice | null>(null);

  /* ── season comparison ── */
  const loadSeason = useCallback(() => {
    if (!ready || !farmId) {
      setSeasonLoading(false);
      return;
    }
    let cancelled = false;
    setSeasonLoading(true);
    setSeasonError(null);
    api
      .seasonComparison(farmId, Number(windowDays))
      .then(async (data) => {
        if (cancelled) return;
        setSeason(data);
        try {
          const history = await api.ndviTimeseries(farmId, Number(windowDays));
          if (!cancelled) {
            setTimeseries(history);
            setTimeseriesIndex(Math.max(0, history.length - 1));
          }
        } catch {
          if (!cancelled) setTimeseries([]);
        }
      })
      .catch((caught) => {
        if (!cancelled) {
          setSeasonError(caught instanceof Error ? caught.message : "Season comparison unavailable.");
          setSeason(null);
        }
      })
      .finally(() => !cancelled && setSeasonLoading(false));
    return () => {
      cancelled = true;
    };
  }, [api, farmId, ready, windowDays]);

  useEffect(() => void loadSeason(), [loadSeason]);

  /* ── yield prediction + history ── */
  const loadYield = useCallback(() => {
    if (!ready || !farmId) {
      setYieldLoading(false);
      return;
    }
    let cancelled = false;
    setYieldLoading(true);
    setYieldError(null);
    api
      .predictYield(farmId)
      .then(async (bundle) => {
        if (cancelled) return;
        setYieldData(bundle);
        try {
          setYieldHistory(await api.yieldHistory(farmId));
        } catch {
          /* history is supplementary — the prediction still stands alone */
        }
      })
      .catch((caught) => {
        if (!cancelled) {
          setYieldError(caught instanceof Error ? caught.message : "Yield model unavailable.");
          setYieldData(null);
        }
      })
      .finally(() => !cancelled && setYieldLoading(false));
    return () => {
      cancelled = true;
    };
  }, [api, farmId, ready]);

  useEffect(() => void loadYield(), [loadYield]);

  /* ── crop knowledge + weather advice (both keyed off the farm) ── */
  useEffect(() => {
    if (!ready) return;
    const cropType = farm?.cropType;
    if (cropType) {
      api.cropGuidance(cropType).then(setGuidance).catch(() => setGuidance(null));
    } else {
      setGuidance(null);
    }
    const lat = farm?.latitude ?? settings.lat;
    const lon = farm?.longitude ?? settings.lon;
    if (typeof lat === "number" && typeof lon === "number") {
      api
        .weatherAdvice(lat, lon, cropType)
        .then(setAdvice)
        .catch(() => setAdvice(null));
    } else {
      setAdvice(null);
    }
  }, [api, ready, farm, settings.lat, settings.lon]);

  const chart = useMemo(() => {
    if (!season?.monthly?.length) return null;
    const months = season.monthly.map((m) => MONTH_NAMES[Number(m.month) - 1] ?? m.month);
    return {
      months,
      series: [
        { label: "This year", values: season.monthly.map((m) => m.thisYear ?? null) },
        { label: "Last year", values: season.monthly.map((m) => m.lastYear ?? null) },
      ],
    };
  }, [season]);

  async function recordActual() {
    const value = Number(actualDraft.replace(",", "."));
    if (!farmId || !Number.isFinite(value) || value <= 0) {
      toast("Enter the harvested yield in tonnes per hectare.", "warn");
      return;
    }
    setSavingYield(true);
    try {
      const result = await api.recordYield(farmId, value);
      const training = typeof (result as { training?: string }).training === "string"
        ? (result as { training: string }).training
        : "";
      toast(`Harvest recorded. ${training}`, "good");
      setActualDraft("");
      loadYield();
    } catch (caught) {
      toast(caught instanceof Error ? caught.message : "Could not record the harvest.", "bad");
    } finally {
      setSavingYield(false);
    }
  }

  const pred = yieldData?.prediction;
  const trendTone = season?.trend === "improving" ? "good" : season?.trend === "declining" ? "bad" : "info";
  const predictedTonnes = pred?.predictedTotalTonnes ?? 0;
  const grossRevenue = predictedTonnes * Number(marketPrice || 0);

  return (
    <>
      <PageHeader
        title="Season & Yield Analytics"
        subtitle={
          farm
            ? `${farmNameOf(farm)} · season-over-season vegetation, yield model and crop demand`
            : "Season-over-season vegetation, yield model and crop demand"
        }
      >
        <Segmented
          value={windowDays}
          onChange={setWindowDays}
          options={[
            { value: "120", label: "4 months" },
            { value: "180", label: "6 months" },
            { value: "365", label: "12 months" },
          ]}
        />
        <button type="button" className="btn btn-ghost" onClick={() => { loadSeason(); loadYield(); }}>
          <Icon name="refresh" size={14} />
          Refresh
        </button>
      </PageHeader>

      {/* ── Season comparison ─────────────────────────────────────────── */}
      <div className="mb-5 grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <Card
          title="Last Year vs This Year"
          icon="history"
          meta={season ? `${season.dataSource ?? "—"} · ${season.thisYear.start} → ${season.thisYear.end}` : "—"}
          bodyClassName="card-body"
        >
          {seasonLoading ? (
            <Skeleton className="h-[250px] w-full" />
          ) : seasonError ? (
            <ErrorNote message={seasonError} />
          ) : chart ? (
            <CompareSeasonsChart months={chart.months} series={chart.series} />
          ) : (
            <EmptyState
              icon="history"
              title="No overlapping months"
              body="The comparison needs at least two months of observations in either season. Run a satellite analysis on the Field Diagnostics screen to build history."
            />
          )}
        </Card>

        <div className="grid content-start gap-4 sm:grid-cols-2 xl:grid-cols-1">
          <StatCard
            icon="satellite"
            label="THIS SEASON NDVI"
            value={season ? season.thisYear.meanNdvi.toFixed(3) : "—"}
            sub={season ? `window since ${season.thisYear.start}` : "loading"}
          />
          <StatCard
            icon="history"
            label="LAST SEASON NDVI"
            value={season ? season.lastYear.meanNdvi.toFixed(3) : "—"}
            sub={season ? `same window a year earlier` : undefined}
            tone="info"
          />
          <StatCard
            icon="trending"
            label="SEASON DELTA"
           value={
             season && season.deltaMean != null
               ? `${season.deltaMean >= 0 ? "+" : ""}${season.deltaMean.toFixed(3)}`
               : "—"
           }
            sub={season?.trend ? `trend: ${season.trend}` : undefined}
            tone={trendTone}
          />
        </div>
      </div>

      {seasonError === null && season && (
        <div className="mb-5">
          <ToneBlock tone={trendTone} icon="info" title={`Vegetation ${season.trend} vs last year`}>
            Mean NDVI moved from {season.lastYear.meanNdvi.toFixed(3)} to {season.thisYear.meanNdvi.toFixed(3)}{" "}
            over the same calendar window. Positive deltas in the monthly table mark plots
            greening faster than last season; negative months deserve a physical check.
          </ToneBlock>
        </div>
      )}

      {timeseries.length > 1 && (
        <div className="mb-5">
          <Card
            title="NDVI Time-lapse"
            icon="history"
            meta={`${timeseries[timeseriesIndex]?.date ?? "—"} · ${timeseriesIndex + 1} of ${timeseries.length}`}
            bodyClassName="card-body"
          >
            <div className="mb-4 flex items-end justify-between gap-4">
              <div>
                <p className="tl">OBSERVED MEAN NDVI</p>
                <p className="font-display text-[26px] font-bold text-ink tabular-nums">
                  {(timeseries[timeseriesIndex]?.mean_ndvi ?? timeseries[timeseriesIndex]?.meanNDVI ?? 0).toFixed(3)}
                </p>
              </div>
              <span className="pill">
                <Icon name="satellite" size={12} />
                Sentinel archive
              </span>
            </div>
            <div className="meter mb-3">
              <span
                style={{
                  width: `${Math.max(0, Math.min(100, Number(timeseries[timeseriesIndex]?.mean_ndvi ?? timeseries[timeseriesIndex]?.meanNDVI ?? 0) * 100))}%`,
                  background: "var(--primary)",
                }}
              />
            </div>
            <input
              type="range"
              min={0}
              max={timeseries.length - 1}
              value={timeseriesIndex}
              onChange={(event) => setTimeseriesIndex(Number(event.target.value))}
              className="w-full accent-[var(--primary)]"
              aria-label="Historical NDVI observation"
            />
          </Card>
        </div>
      )}

      {/* ── Yield prediction ──────────────────────────────────────────── */}
      <div className="mb-5 grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <Card
          title="Yield Prediction"
          icon="sprout"
          meta={pred ? `model: ${String(yieldData?.model?.type ?? "ridge regression")}` : "—"}
          bodyClassName="card-body space-y-4"
        >
          {yieldLoading ? (
            <>
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-16 w-full" />
            </>
          ) : yieldError ? (
            <ErrorNote message={yieldError} />
          ) : pred ? (
            <>
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="tl">ESTIMATED YIELD · {pred.crop?.toUpperCase() ?? "CROP"}</p>
                  <p className="font-display text-[30px] font-bold leading-tight text-ink tabular-nums">
                    {pred.predictedYieldTHa}
                    <span className="ml-1 text-[14px] font-medium text-muted">t/ha</span>
                  </p>
                  <p className="mt-1 text-[12px] text-muted">
                    95% band {pred.confidenceLowTHa}–{pred.confidenceHighTHa} t/ha ·{" "}
                    {pred.quintalsPerHectare} quintals/ha · {pred.percentOfPotential}% of the {pred.potentialTHa} t/ha potential
                  </p>
                </div>
                <div className="text-right">
                  <p className="tl">FIELD TOTAL</p>
                  <p className="font-mono text-[18px] font-semibold text-primary tabular-nums">
                    {pred.predictedTotalTonnes ?? "—"} t
                  </p>
                  <p className="text-[11.5px] text-muted">over {pred.areaHectares} ha</p>
                </div>
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                {(pred.dominantFactors ?? []).map((factor) => (
                  <span key={factor} className="chip justify-start">
                    <Icon name="check" size={12} />
                    {factor}
                  </span>
                ))}
              </div>

              <form
                className="flex flex-wrap items-center gap-2 border-t border-line pt-3"
                onSubmit={(event) => {
                  event.preventDefault();
                  void recordActual();
                }}
              >
                <label htmlFor="actual-yield" className="text-[12.5px] text-ink-soft">
                  Harvest already done? Record the real cut to train the model:
                </label>
                <input
                  id="actual-yield"
                  className="field w-32"
                  value={actualDraft}
                  onChange={(event) => setActualDraft(event.target.value)}
                  placeholder="t/ha"
                  inputMode="decimal"
                  disabled={savingYield}
                />
                <button type="submit" className="btn btn-primary" disabled={savingYield || !actualDraft.trim()}>
                  <Icon name={savingYield ? "refresh" : "check"} size={14} className={savingYield ? "spin" : undefined} />
                  Record
                </button>
              </form>

              {yieldHistory.length > 0 && (
                <div className="border-t border-line pt-3">
                  <p className="tl mb-1">Season records</p>
                  {yieldHistory.slice(-8).map((row, i) => (
                    <KeyValue
                      key={`${row.season ?? i}-${row.kind}-${row.createdAt ?? i}`}
                      label={`${row.season ?? "—"} · ${row.crop ?? ""} · ${row.kind}`}
                      value={
                        row.kind === "actual"
                          ? `${row.actualTHa} t/ha (actual)`
                          : `${row.predictedTHa ?? "—"} t/ha (predicted)`
                      }
                    />
                  ))}
                </div>
              )}

              <div className="grid gap-3 border-t border-line pt-3 sm:grid-cols-[160px_minmax(0,1fr)]">
                <label>
                  <span className="tl mb-1.5 block">Market price</span>
                  <span className="flex items-center">
                    <span className="field mr-[-42px] w-10 border-0 bg-transparent pr-0 text-muted">₹</span>
                    <input
                      className="field pl-7"
                      value={marketPrice}
                      onChange={(event) => setMarketPrice(event.target.value)}
                      inputMode="numeric"
                      aria-label="Expected market price per tonne"
                    />
                  </span>
                </label>
                <div className="rounded-xl border border-line bg-sunken px-4 py-3">
                  <p className="tl">ESTIMATED GROSS REVENUE</p>
                  <p className="mt-1 font-display text-[22px] font-bold text-primary tabular-nums">
                    ₹{grossRevenue.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
                  </p>
                  <p className="mt-0.5 text-[11.5px] text-muted">
                    {predictedTonnes.toFixed(2)} tonnes × ₹{Number(marketPrice || 0).toLocaleString("en-IN")} / tonne
                  </p>
                </div>
              </div>
            </>
          ) : (
            <EmptyState
              icon="sprout"
              title="No prediction available"
              body="The yield model needs a selected field with NDVI, weather and soil evidence to reason over."
            />
          )}
        </Card>

        {/* ── Crop knowledge base ── */}
        <Card
          title="Crop Guidance"
          icon="leaf"
          meta={guidance?.known ? guidance.crop : farm?.cropType ?? "—"}
          bodyClassName="card-body space-y-3"
        >
          {!farm?.cropType ? (
            <EmptyState
              icon="leaf"
              title="No crop on record"
              body="Set a crop type when creating or editing the field and the agronomic knowledge base will attach its water, nutrient and pest plan here."
            />
          ) : guidance?.known ? (
            <>
              <KeyValue label="Season & duration" value={`${guidance.season ?? "—"} · ${guidance.durationDays ?? "—"} d`} />
              <KeyValue label="Water demand" value={`${guidance.waterRequirementMm} mm · every ${guidance.irrigationIntervalDays} d`} />
              <KeyValue label="Yield potential" value={`${guidance.yieldPotentialTHa} t/ha`} />
              <KeyValue label="Preferred pH" value={(guidance.preferredSoilPh ?? []).join("–")} />
              {guidance.stageAdvice && (
                <ToneBlock tone="primary" icon="flask" title="Stage focus">
                  {guidance.stageAdvice}
                </ToneBlock>
              )}
              {guidance.nutritionPlan && (
                <div>
                  <p className="tl mb-1">Nutrition plan</p>
                  <p className="text-[12px] leading-relaxed text-ink">
                    <strong>Basal:</strong> {guidance.nutritionPlan.basal ?? "—"}
                    <br />
                    <strong>Top dress:</strong> {guidance.nutritionPlan.topdress_n ?? "—"}
                  </p>
                </div>
              )}
              <div className="grid gap-2 sm:grid-cols-2">
                <div>
                  <p className="tl mb-1">Pest watch</p>
                  <div className="flex flex-wrap gap-1.5">
                    {(guidance.pestWatch ?? []).map((p) => (
                      <span key={p} className="chip"><Icon name="bug" size={11} />{p}</span>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="tl mb-1">Disease watch</p>
                  <div className="flex flex-wrap gap-1.5">
                    {(guidance.diseaseWatch ?? []).map((d) => (
                      <span key={d} className="chip"><Icon name="shield" size={11} />{d}</span>
                    ))}
                  </div>
                </div>
              </div>
              {guidance.harvestSigns && (
                <ToneBlock tone="info" icon="calendar" title="Harvest signals">
                  {guidance.harvestSigns}
                </ToneBlock>
              )}
              <p className="text-[11px] leading-relaxed text-faint">{guidance.disclaimer}</p>
            </>
          ) : (
            <EmptyState
              icon="leaf"
              title={`No profile for ${farm.cropType} yet`}
              body="The knowledge base covers major Indian field crops; generic NPK and irrigation guidance still applies to this crop."
            />
          )}
        </Card>
      </div>

      {/* ── Weather advice rules ───────────────────────────────────────── */}
      <Card
        title="Weather & Field-Work Advice"
        icon="cloud"
        meta={advice ? `status: ${advice.status}` : "—"}
        bodyClassName="card-body"
      >
        {advice ? (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {advice.advisories.map((item, index) => (
              <ToneBlock
                key={`${item.title}-${index}`}
                tone={SEVERITY_TONE[item.severity] ?? "info"}
                icon={item.kind === "irrigation" ? "droplet" : item.kind === "spraying" ? "wind" : item.kind === "temperature" ? "thermometer" : item.kind === "soil" ? "flask" : item.kind === "drainage" ? "rain" : "info"}
                title={item.title}
              >
                {item.detail}
                {item.action && <p className="mt-1 font-semibold text-ink">{item.action}</p>}
              </ToneBlock>
            ))}
          </div>
        ) : (
          <p className="text-[12.5px] text-muted">
            Live advice could not be reached. The weather upstream may be briefly unavailable — refresh to retry.
          </p>
        )}
      </Card>
    </>
  );
}
