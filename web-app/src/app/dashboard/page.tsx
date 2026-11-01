'use client';

/**
 * Dashboard — estate-level summary of the active account.
 *
 * Deliberately avoids the NDVI endpoint: that is the one call the backend
 * charges real time for, and it belongs on Field Diagnostics where the farmer
 * asks for it. Everything here comes from the cheap reads — the field registry,
 * Open-Meteo, the IoT service and the notification store.
 */

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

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
  farmAreaOf,
  farmCropOf,
  farmIdOf,
  farmNameOf,
  farmStageOf,
  isRead,
  notifIdOf,
  severityTone,
  weatherIconKey,
} from "@/lib/normalize";
import type { AppNotification, FarmOverview, SoilReading, WeatherReport } from "@/lib/types";

export default function DashboardPage() {
  const { api, settings, ready, farm, farms, farmsError, online, reloadFarms, selectFarm } = useApp();
  const [weather, setWeather] = useState<WeatherReport | null>(null);
  const [soil, setSoil] = useState<SoilReading | null>(null);
  const [overview, setOverview] = useState<FarmOverview | null>(null);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const farmId = settings.selectedFarmId;

  const load = useCallback(async () => {
    if (!ready) return;
    setLoading(true);
    setError(null);
    const lat = farm?.latitude ?? settings.lat;
    const lon = farm?.longitude ?? settings.lon;

    // Independent reads: one failing service must not blank the whole screen.
    const results = await Promise.allSettled([
      api.weather(lat, lon, settings.locationName),
      api.soil(lat, lon),
      api.notifications(),
      farmId ? api.farmOverview(farmId) : Promise.resolve(null),
    ]);

    const [w, s, n, o] = results;
    setWeather(w.status === "fulfilled" ? w.value : null);
    setSoil(s.status === "fulfilled" ? s.value : null);
    setNotifications(n.status === "fulfilled" ? n.value : []);
    setOverview(o.status === "fulfilled" && o.value ? o.value : null);

    const firstError = results.find((r) => r.status === "rejected");
    if (firstError && firstError.status === "rejected") {
      setError(firstError.reason instanceof Error ? firstError.reason.message : "Partial load failed");
    }
    setLoading(false);
  }, [api, farm?.latitude, farm?.longitude, farmId, ready, settings.lat, settings.locationName, settings.lon]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalArea = farms.reduce((sum, item) => sum + farmAreaOf(item), 0);
  const unread = notifications.filter((n) => !isRead(n)).length;
  const current = weather?.current;
  const alerts = (overview?.alerts ?? []).filter((a) => !isRead(a));

  return (
    <>
      <PageHeader title="Field Overview" subtitle={`${settings.locationName} · ${farms.length} field${farms.length === 1 ? "" : "s"} under management`}>
        <button type="button" className="btn btn-ghost" onClick={() => void load()} disabled={loading}>
          <Icon name="refresh" size={15} className={loading ? "spin" : undefined} />
          Refresh
        </button>
      </PageHeader>

      {(error || farmsError) && !online && (
        <div className="mb-5">
          <ErrorNote message={error ?? farmsError ?? "Backend unreachable."} />
        </div>
      )}

      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
        <StatCard icon="map" label="Fields" value={farms.length} sub={online ? "Registry synced" : "Offline cache"} />
        <StatCard
          icon="target"
          label="Under Management"
          value={`${totalArea.toFixed(1)} ha`}
          sub="Sum of registered area"
          tone="info"
        />
        <StatCard
          icon="thermometer"
          label="Air Temperature"
          value={current?.temperature !== undefined ? `${Math.round(current.temperature)}°C` : "—"}
          sub={current?.condition ?? "Awaiting weather feed"}
          tone="warn"
        />
        <StatCard
          icon="droplet"
          label="Soil Moisture"
          value={soil?.soil_moisture_pct !== undefined ? `${soil.soil_moisture_pct}%` : "—"}
          sub={soil?.source ?? "Sensor model"}
          tone={(soil?.soil_moisture_pct ?? 0) < 30 ? "bad" : "good"}
        />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Card
          title="Field Registry"
          icon="layers"
          meta={farms.length ? `${farms.length} plots` : "No plots"}
          actions={
            <button type="button" className="btn btn-ghost !px-3 !py-1.5 !text-[12px]" onClick={() => void reloadFarms()}>
              <Icon name="refresh" size={13} />
              Sync
            </button>
          }
          bodyClassName="p-0"
        >
          {loading && !farms.length ? (
            <div className="space-y-3 p-4">
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
          ) : farms.length === 0 ? (
            <EmptyState
              icon="map"
              title="No fields registered"
              body="Draw a boundary on the Field Map to start collecting satellite and sensor telemetry for a plot."
              action={
                <Link href="/field-map" className="btn btn-primary">
                  <Icon name="plus" size={15} />
                  Map a field
                </Link>
              }
            />
          ) : (
            <ul>
              {farms.map((item) => {
                const id = farmIdOf(item);
                const active = id === settings.selectedFarmId;
                return (
                  <li key={id} className="border-b border-line last:border-0">
                    {/* Selecting a row promotes that plot to the active field everywhere. */}
                    <button
                      type="button"
                      onClick={() => selectFarm(id)}
                      data-active={active}
                      className="listrow"
                    >
                      <span className="listrow-dot" />
                      <span className="min-w-0 flex-1 text-left">
                        <span className="block truncate font-display text-[13.5px] font-semibold text-ink">
                          {farmNameOf(item)}
                        </span>
                        <span className="mt-0.5 block truncate text-[11.5px] text-muted">
                          {farmCropOf(item)} · {farmStageOf(item)} · {item.location ?? settings.locationName}
                        </span>
                      </span>
                      <span className="hidden shrink-0 font-mono text-[11.5px] tabular-nums text-muted sm:block">
                        {farmAreaOf(item).toFixed(1)} ha
                      </span>
                      <span className="text-faint">
                        <Icon name="chevronRight" size={14} />
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <div className="space-y-5">
          <Card title="Live Conditions" icon="cloud" meta={weather?.location ?? settings.locationName}>
            {loading && !weather ? (
              <Skeleton className="h-24 w-full" />
            ) : !current ? (
              <EmptyState icon="cloud" title="No weather feed" body="Open-Meteo did not respond for these coordinates." />
            ) : (
              <>
                <div className="mb-3 flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-warn-tint text-warn">
                    <Icon name={weatherIconKey(current.icon, current.condition)} size={20} />
                  </span>
                  <span>
                    <span className="block font-display text-[22px] font-semibold leading-none text-ink tabular-nums">
                      {current.temperature !== undefined ? `${Math.round(current.temperature)}°C` : "—"}
                    </span>
                    <span className="mt-1 block text-[12px] text-muted">{current.condition ?? "—"}</span>
                  </span>
                </div>
                <KeyValue label="Humidity" value={current.humidity !== undefined ? `${Math.round(current.humidity)}%` : "—"} />
                <KeyValue label="Wind" value={current.windSpeed !== undefined ? `${current.windSpeed} km/h` : "—"} />
                <KeyValue
                  label="7-day rainfall"
                  value={
                    weather?.forecast?.length
                      ? `${weather.forecast.reduce((sum, d) => sum + (d.precipitationSum ?? 0), 0).toFixed(1)} mm`
                      : "—"
                  }
                />
              </>
            )}
          </Card>

          <Card title="Notices" icon="bell" meta={unread ? `${unread} unread` : "All read"} bodyClassName="p-0">
            {notifications.length === 0 ? (
              <p className="px-4 py-6 text-center text-[12.5px] text-muted">
                {online ? "Nothing needs attention." : "Connect the backend to load notices."}
              </p>
            ) : (
              <ul className="max-h-[220px] overflow-y-auto">
                {notifications.slice(0, 6).map((item) => {
                  const tone = severityTone(item.severity);
                  return (
                    <li key={notifIdOf(item)} className="flex gap-2.5 border-b border-line px-4 py-3 last:border-0">
                      <span className={tone === "bad" ? "text-bad" : tone === "warn" ? "text-warn" : "text-muted"}>
                        <Icon name={tone === "info" || tone === "good" ? "info" : "alert"} size={14} className="mt-0.5" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[12.5px] font-semibold text-ink">{item.title ?? "Notice"}</span>
                        <span className="mt-0.5 block text-[12px] leading-relaxed text-muted">{item.message}</span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>
      </div>

      {alerts.length > 0 && (
        <div className="mt-5">
          <Card title="Unresolved Field Alerts" icon="alert" meta={`${alerts.length} on ${farmNameOf(farm ?? farms[0] ?? {})}`}>
            <div className="space-y-2.5">
              {alerts.slice(0, 4).map((alert, index) => (
                <ToneBlock key={alert.alertId ?? index} tone={severityTone(alert.severity)} title={alert.title ?? "Alert"}>
                  {alert.message}
                </ToneBlock>
              ))}
            </div>
          </Card>
        </div>
      )}

      <div className="mt-5 grid gap-3.5 sm:grid-cols-3">
        <QuickLink href="/" icon="satellite" title="Satellite Diagnostics" body="Run a Sentinel-2 NDVI scan over the active boundary." />
        <QuickLink href="/disease" icon="camera" title="Leaf Pathology" body="Upload a leaf photo for the vision model to classify." />
        <QuickLink href="/sensors" icon="pulse" title="Soil Telemetry" body="Moisture, temperature, pH and N-P-K with advisories." />
      </div>
    </>
  );
}

function QuickLink({
  href,
  icon,
  title,
  body,
}: {
  href: string;
  icon: string;
  title: string;
  body: string;
}) {
  return (
    <Link
      href={href}
      className="card group flex items-start gap-3 px-4 py-4 transition-transform duration-200 hover:-translate-y-0.5"
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-primary-tint text-primary">
        <Icon name={icon} size={17} />
      </span>
      <span className="min-w-0">
        <span className="flex items-center gap-1.5 font-display text-[13.5px] font-semibold text-ink">
          {title}
          <Icon
            name="arrowRight"
            size={13}
            className="opacity-0 transition-opacity duration-200 group-hover:opacity-100"
          />
        </span>
        <span className="mt-1 block text-[12px] leading-relaxed text-muted">{body}</span>
      </span>
    </Link>
  );
}
