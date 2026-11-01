'use client';

/**
 * Weather Forecast.
 *
 * Backed by the free Open-Meteo route, which needs no API key and no auth
 * header — the only screen that stays useful when the farmer has not pasted a
 * Firebase token into Settings.
 *
 * Searching a place re-centres the whole application: the coordinates land in
 * settings, so Field Diagnostics, Sensors and the top-bar pill all follow the
 * same location rather than each keeping their own.
 */

import { useCallback, useEffect, useState } from "react";

import { useApp } from "@/components/AppProvider";
import { Icon } from "@/components/Icon";
import { Sparkline } from "@/components/Sparkline";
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
import { weatherIconKey } from "@/lib/normalize";
import type { WeatherReport } from "@/lib/types";

export default function WeatherPage() {
  const { api, settings, update, toast, ready } = useApp();
  const [report, setReport] = useState<WeatherReport | null>(null);
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!ready) return;
    setLoading(true);
    setError(null);
    try {
      setReport(await api.weather(settings.lat, settings.lon, settings.locationName));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The weather service did not respond.");
      setReport(null);
    } finally {
      setLoading(false);
    }
  }, [api, ready, settings.lat, settings.locationName, settings.lon]);

  useEffect(() => {
    void load();
  }, [load]);

  async function search() {
    const term = query.trim();
    if (term.length < 2) {
      toast("Type at least two characters of a place name.", "warn");
      return;
    }
    setSearching(true);
    try {
      const found = await api.geocode(term);
      if (!found?.latitude || !found?.longitude) {
        toast(`No match for "${term}".`, "warn");
        return;
      }
      /* The geocoder gives name / admin1 / country; join only the parts present
         so a village match doesn't read as "Mandya, , India". */
      const label = [found.name ?? term, found.admin1, found.country]
        .filter((part): part is string => Boolean(part))
        .join(", ");
      update({ lat: found.latitude, lon: found.longitude, locationName: label });
      setQuery("");
      toast(`Re-centred on ${label}.`, "good");
    } catch (caught) {
      toast(caught instanceof Error ? caught.message : "Geocoding failed.", "bad");
    } finally {
      setSearching(false);
    }
  }

  const current = report?.current;
  const wind = current?.windSpeed;
  const forecast = report?.forecast ?? [];
  const alerts = report?.alerts ?? [];
  const totalRain = forecast.reduce((sum, day) => sum + (day.precipitationSum ?? 0), 0);
  const hottest = forecast.reduce(
    (max, day) => Math.max(max, day.temperatureMax ?? -100),
    -100,
  );

  return (
    <>
      <PageHeader
        title="Microclimate Forecast"
        subtitle={`${report?.location ?? settings.locationName} · ${settings.lat.toFixed(4)}, ${settings.lon.toFixed(4)}`}
      >
        <form
          className="flex items-center gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            void search();
          }}
        >
          <span className="relative">
            <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted">
              <Icon name="search" size={14} />
            </span>
            <input
              className="field !w-[190px] !pl-8"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search a place"
              aria-label="Search a location"
            />
          </span>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={searching}
            title="Re-centre every screen on this location"
          >
            <Icon name={searching ? "refresh" : "pin"} size={15} className={searching ? "spin" : undefined} />
            Go
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => void load()} disabled={loading} aria-label="Refresh forecast">
            <Icon name="refresh" size={15} className={loading ? "spin" : undefined} />
          </button>
        </form>
      </PageHeader>

      {error && (
        <div className="mb-5">
          <ErrorNote message={error} />
        </div>
      )}

      {loading && !report ? (
        <div className="grid gap-5 xl:grid-cols-[340px_minmax(0,1fr)]">
          <Skeleton className="h-[300px] w-full rounded-[14px]" />
          <Skeleton className="h-[300px] w-full rounded-[14px]" />
        </div>
      ) : !report ? (
        <Card>
          {/* The client already retried the upstream; offer a manual retry
              rather than leaving the screen as a dead end. */}
          <EmptyState
            icon="cloud"
            title="No forecast available"
            body={error ?? "Open-Meteo returned nothing for these coordinates, even after retrying."}
            action={
              <button type="button" className="btn btn-primary" onClick={() => void load()} disabled={loading}>
                <Icon name="refresh" size={15} className={loading ? "spin" : undefined} />
                Retry forecast
              </button>
            }
          />
        </Card>
      ) : (
        <>
          {alerts.length > 0 && (
            <div className="mb-5 space-y-2.5">
              {alerts.map((alert, index) => (
                <ToneBlock
                  key={index}
                  tone={alert.severity === "severe" ? "bad" : "warn"}
                  icon="alert"
                  title={alert.title ?? alert.type ?? "Weather advisory"}
                >
                  {alert.message}
                </ToneBlock>
              ))}
            </div>
          )}

          <div className="grid gap-5 xl:grid-cols-[340px_minmax(0,1fr)]">
            <Card title="Current Conditions" icon="sun" meta={current?.time ?? "now"} bodyClassName="card-body space-y-4">
              <div className="flex items-center gap-4">
                <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-warn-tint text-warn">
                  <Icon name={weatherIconKey(current?.icon, current?.condition)} size={30} strokeWidth={1.6} />
                </span>
                <span>
                  <span className="block font-display text-[34px] font-semibold leading-none text-ink tabular-nums">
                    {current?.temperature !== undefined ? `${Math.round(current.temperature)}°` : "—"}
                  </span>
                  <span className="mt-1 block text-[12.5px] text-muted">{current?.condition ?? "—"}</span>
                </span>
              </div>
              <KeyValue label="Humidity" value={current?.humidity !== undefined ? `${Math.round(current.humidity)}%` : "—"} />
              <KeyValue label="Wind speed" value={current?.windSpeed !== undefined ? `${current.windSpeed} km/h` : "—"} />
              <KeyValue label="7-day rain" value={`${totalRain.toFixed(1)} mm`} />
              <KeyValue label="Peak" value={hottest > -100 ? `${Math.round(hottest)}°C` : "—"} />
              <KeyValue label="Timezone" value={report.timezone ?? "—"} mono={false} />
            </Card>

            <div className="space-y-5">
              <Card title="Seven-Day Outlook" icon="calendar" meta={`${forecast.length} days`} bodyClassName="p-0">
                {forecast.length === 0 ? (
                  <EmptyState icon="calendar" title="No daily forecast" body="The upstream model returned no days for this location." />
                ) : (
                  <div className="grid grid-cols-2 gap-px bg-line sm:grid-cols-4 xl:grid-cols-7">
                    {forecast.map((day, index) => (
                      <div key={day.date} className="day-cell">
                        <span className="block font-mono text-[10.5px] uppercase tracking-[0.08em] text-muted">
                          {new Date(day.date).toLocaleDateString("en-IN", { weekday: "short" })}
                        </span>
                        <span className="my-2 block text-primary">
                          <Icon name={weatherIconKey(day.icon, day.condition)} size={22} strokeWidth={1.6} />
                        </span>
                        <span className="block font-display text-[15px] font-semibold text-ink tabular-nums">
                          {day.temperatureMax !== undefined ? `${Math.round(day.temperatureMax)}°` : "—"}
                          <span className="text-muted">
                            {day.temperatureMin !== undefined ? ` / ${Math.round(day.temperatureMin)}°` : ""}
                          </span>
                        </span>
                        <span className="mt-1 block truncate text-[11px] text-muted" title={day.condition}>
                          {day.condition ?? "—"}
                        </span>
                        <span className="mt-1.5 block font-mono text-[10.5px] text-info tabular-nums">
                          {day.precipitationSum !== undefined ? `${day.precipitationSum.toFixed(1)} mm` : ""}
                        </span>
                        {index === 0 && <span className="live-dot mt-2" />}
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              <Card title="Rainfall Distribution" icon="chart" meta="millimetres per day" bodyClassName="card-body">
                {forecast.length < 2 ? (
                  <EmptyState icon="chart" title="Need more days" body="Two or more forecast days are required to plot the distribution." />
                ) : (
                  <Sparkline
                    points={forecast.map((day) => ({
                      label: new Date(day.date).toLocaleDateString("en-IN", { weekday: "short" }),
                      value: day.precipitationSum ?? 0,
                    }))}
                    tone="info"
                    unit=" mm"
                  />
                )}
              </Card>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3.5 sm:grid-cols-4">
            <StatCard
              icon="droplet"
              label="Weekly Rain"
              value={`${totalRain.toFixed(1)} mm`}
              sub={totalRain > 40 ? "Hold irrigation" : totalRain < 8 ? "Dry spell — irrigate" : "Normal"}
              tone={totalRain > 40 ? "warn" : totalRain < 8 ? "bad" : "good"}
            />
            <StatCard icon="thermometer" label="Peak Temp" value={hottest > -100 ? `${Math.round(hottest)}°C` : "—"} sub={hottest > 36 ? "Heat stress risk" : "Within tolerance"} tone={hottest > 36 ? "bad" : "good"} />
            <StatCard icon="wind" label="Wind" value={wind !== undefined ? `${wind} km/h` : "—"} sub={wind !== undefined && wind > 25 ? "Spraying not advised" : "Spray window open"} tone={wind !== undefined && wind > 25 ? "warn" : "info"} />
            <StatCard icon="alert" label="Advisories" value={alerts.length} sub={alerts.length ? "Read before field work" : "All clear"} tone={alerts.length ? "warn" : "good"} />
          </div>
        </>
      )}
    </>
  );
}
