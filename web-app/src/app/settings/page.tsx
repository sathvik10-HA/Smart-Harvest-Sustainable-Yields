'use client';

/**
 * Settings.
 *
 * The only screen that touches transport: backend base URL, the Firebase ID
 * token and the coordinates every weather/soil/satellite call is keyed on.
 *
 * Those four live in a local draft rather than straight in the provider,
 * because `createApi` is memoised on `apiBaseUrl` and `authToken` — binding the
 * inputs directly would rebuild the client and re-fetch the farm registry on
 * every keystroke. "Apply" commits the draft; "Test" probes it first using a
 * throwaway client, so a typo is caught before it can blank the other screens.
 *
 * Theme, language and NDVI source are single-click choices and commit
 * immediately. Everything is written to the same `smartHarvest*` localStorage
 * keys the legacy frontend used, so switching between the two does not require
 * re-entering anything.
 */

import { useCallback, useEffect, useState } from "react";

import { Icon } from "@/components/Icon";
import { useApp } from "@/components/AppProvider";
import type { NdviSource, Theme } from "@/components/AppProvider";
import {
  Card,
  ErrorNote,
  KeyValue,
  PageHeader,
  Segmented,
  ToneBlock,
} from "@/components/ui";
import { createApi } from "@/lib/api";
import type { GeeStatus, HealthStatus } from "@/lib/types";
import { LANGUAGES, type Lang } from "@/lib/translations";

interface Draft {
  apiBaseUrl: string;
  authToken: string;
  lat: string;
  lon: string;
  locationName: string;
}

const SERVICE_LABEL: Record<string, string> = {
  database: "Firestore",
  weather: "Weather provider",
  ai_model: "Vision model",
  satellite: "Satellite pipeline",
};

function serviceTone(value?: string): "good" | "warn" | "bad" {
  const s = (value ?? "").toLowerCase();
  if (s.includes("healthy") || s.includes("loaded") || s.includes("available")) return "good";
  if (s.includes("fallback") || s.includes("degraded") || s.includes("unavailable")) return "warn";
  return s ? "bad" : "warn";
}

export default function SettingsPage() {
  const { settings, update, ready, theme, toggleTheme, lang, toast, farms, online, reloadFarms } =
    useApp();
  const [draft, setDraft] = useState<Draft>({
    apiBaseUrl: settings.apiBaseUrl,
    authToken: settings.authToken,
    lat: String(settings.lat),
    lon: String(settings.lon),
    locationName: settings.locationName,
  });
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [gee, setGee] = useState<GeeStatus | null>(null);
  const [probing, setProbing] = useState(false);
  const [probeError, setProbeError] = useState<string | null>(null);

  /* Mirror committed settings into the draft once the provider has hydrated. */
  useEffect(() => {
    if (!ready) return;
    setDraft({
      apiBaseUrl: settings.apiBaseUrl,
      authToken: settings.authToken,
      lat: String(settings.lat),
      lon: String(settings.lon),
      locationName: settings.locationName,
    });
  }, [ready, settings.apiBaseUrl, settings.authToken, settings.lat, settings.lon, settings.locationName]);

  const set = useCallback(
    (patch: Partial<Draft>) => setDraft((prev) => ({ ...prev, ...patch })),
    [],
  );

  const dirty =
    draft.apiBaseUrl !== settings.apiBaseUrl ||
    draft.authToken !== settings.authToken ||
    draft.lat !== String(settings.lat) ||
    draft.lon !== String(settings.lon) ||
    draft.locationName !== settings.locationName;

  function apply() {
    const lat = Number(draft.lat);
    const lon = Number(draft.lon);
    if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
      toast("Latitude must be a number between -90 and 90.", "bad");
      return;
    }
    if (!Number.isFinite(lon) || lon < -180 || lon > 180) {
      toast("Longitude must be a number between -180 and 180.", "bad");
      return;
    }
    if (!draft.apiBaseUrl.trim()) {
      toast("The backend cannot be reached without a base URL.", "bad");
      return;
    }
    update({
      apiBaseUrl: draft.apiBaseUrl.trim().replace(/\/+$/, ""),
      authToken: draft.authToken.trim(),
      lat,
      lon,
      locationName: draft.locationName.trim() || "Unlabelled location",
    });
    toast("Settings applied and stored on this device.", "good");
  }

  /** Probe the draft configuration with a disposable client, leaving global state alone. */
  async function probe() {
    setProbing(true);
    setProbeError(null);
    const client = createApi({
      baseUrl: draft.apiBaseUrl.trim().replace(/\/+$/, ""),
      authToken: draft.authToken.trim(),
    });
    try {
      const [h, g] = await Promise.all([
        client.health(),
        client.geeStatus().catch(() => null),
      ]);
      setHealth(h);
      setGee(g);
      toast(`${h.appName ?? "Backend"} responded.`, "good");
    } catch (caught) {
      setHealth(null);
      setGee(null);
      setProbeError(caught instanceof Error ? caught.message : "The backend did not respond.");
    } finally {
      setProbing(false);
    }
  }

  function useDeviceLocation() {
    if (!("geolocation" in navigator)) {
      toast("This browser does not expose a geolocation source.", "warn");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        set({
          lat: position.coords.latitude.toFixed(4),
          lon: position.coords.longitude.toFixed(4),
        });
        toast("Coordinates filled from the device — press Apply to commit.", "info");
      },
      () => toast("Location permission was denied or timed out.", "warn"),
      { enableHighAccuracy: true, timeout: 8000 },
    );
  }

  function resetDefaults() {
    update({
      apiBaseUrl: "http://127.0.0.1:8000",
      authToken: "",
      lat: 12.5218,
      lon: 76.8951,
      locationName: "Mandya, Karnataka",
      selectedFarmId: "",
      ndviSource: "auto",
    });
    toast("Reset to the repository defaults.", "info");
  }

  const services = health?.services;

  return (
    <>
      <PageHeader
        title="Operations Settings"
        subtitle="Backend link, field coordinates and interface preferences — stored in this browser only"
      >
        <span className="pill">
          <span className="live-dot" />
          {online ? "BACKEND REACHABLE" : "BACKEND UNREACHABLE"}
        </span>
        <button type="button" className="btn btn-ghost" onClick={() => void probe()} disabled={probing}>
          <Icon name="pulse" size={15} className={probing ? "spin" : undefined} />
          Test link
        </button>
        <button type="button" className="btn btn-primary" onClick={apply} disabled={!dirty}>
          <Icon name="check" size={15} />
          {dirty ? "Apply changes" : "Applied"}
        </button>
      </PageHeader>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-5">
          <Card title="Backend Link" icon="wifi" meta={settings.apiBaseUrl} bodyClassName="card-body space-y-3.5">
            <label className="block">
              <span className="tl mb-1.5 block">API BASE URL</span>
              <input
                className="field font-mono"
                value={draft.apiBaseUrl}
                onChange={(event) => set({ apiBaseUrl: event.target.value })}
                placeholder="http://127.0.0.1:8000"
                spellCheck={false}
                autoComplete="off"
              />
            </label>

            <div className="flex flex-wrap gap-2">
              {["http://127.0.0.1:8000", "http://localhost:8000"].map((url) => (
                <button key={url} type="button" className="chip" onClick={() => set({ apiBaseUrl: url })}>
                  <Icon name="globe" size={12} />
                  {url}
                </button>
              ))}
            </div>

            <label className="block">
              <span className="tl mb-1.5 block">FIREBASE ID TOKEN</span>
              <input
                className="field font-mono"
                type="password"
                value={draft.authToken}
                onChange={(event) => set({ authToken: event.target.value })}
                placeholder="Paste a token only when the backend runs with ALLOW_DEV_AUTH disabled"
                spellCheck={false}
                autoComplete="off"
              />
            </label>

            <ToneBlock tone="info" icon="info" title="Why the token is optional here">
              With <code>ALLOW_DEV_AUTH=true</code> the backend falls back to the
              <code> dev_farmer_123</code> identity whenever no
              <code> Authorization</code> header is sent, so every route resolves without a
              token. Paste a real ID token when you want records scoped to your own account.
            </ToneBlock>

            {probeError && <ErrorNote message={probeError} />}

            {health && (
              <div className="rounded-xl border border-line bg-sunken p-3.5">
                <p className="tl mb-2">LAST HANDSHAKE · {new Date(health.timestamp ?? Date.now()).toLocaleString("en-IN")}</p>
                <div className="space-y-1.5">
                  <KeyValue label="Service" value={`${health.appName ?? "backend"} · ${health.environment ?? "unknown env"}`} mono={false} />
                  {services &&
                    Object.entries(services).map(([key, value]) => (
                      <div key={key} className="flex items-center justify-between gap-4 border-b border-line py-2 last:border-0">
                        <span className="text-[12.5px] text-muted">{SERVICE_LABEL[key] ?? key}</span>
                        <span className={`status-chip status-chip-${serviceTone(value)}`}>
                          {value || "no response"}
                        </span>
                      </div>
                    ))}
                </div>
              </div>
            )}
          </Card>

          <Card title="Field Coordinates" icon="pin" meta={settings.locationName} bodyClassName="card-body space-y-3.5">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="tl mb-1.5 block">LATITUDE</span>
                <input
                  className="field font-mono"
                  inputMode="decimal"
                  value={draft.lat}
                  onChange={(event) => set({ lat: event.target.value })}
                />
              </label>
              <label className="block">
                <span className="tl mb-1.5 block">LONGITUDE</span>
                <input
                  className="field font-mono"
                  inputMode="decimal"
                  value={draft.lon}
                  onChange={(event) => set({ lon: event.target.value })}
                />
              </label>
            </div>

            <label className="block">
              <span className="tl mb-1.5 block">LOCATION LABEL</span>
              <input
                className="field"
                value={draft.locationName}
                onChange={(event) => set({ locationName: event.target.value })}
                placeholder="Village / district as it should appear in headers"
              />
            </label>

            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn btn-ghost" onClick={useDeviceLocation}>
                <Icon name="target" size={15} />
                Use device location
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  set({ lat: "12.5218", lon: "76.8951", locationName: "Mandya, Karnataka" });
                  toast("Filled the Mandya demo parcel — press Apply to commit.", "info");
                }}
              >
                <Icon name="sprout" size={15} />
                Demo region
              </button>
            </div>

            <p className="text-[11.5px] leading-relaxed text-faint">
              These coordinates drive Live Sensors, the forecast and the satellite basemap. Field
              boundaries come from the backend instead, so a boundary you traced is never overwritten
              from here.
            </p>
          </Card>

          <Card title="Vegetation Index Pipeline" icon="satellite" meta={settings.ndviSource.toUpperCase()} bodyClassName="card-body space-y-3.5">
            <Segmented
              value={settings.ndviSource}
              onChange={(ndviSource) => update({ ndviSource: ndviSource as NdviSource })}
              options={[
                { value: "auto", label: "AUTO" },
                { value: "gee", label: "GEE" },
                { value: "agro", label: "AGRO" },
              ]}
            />
            <p className="text-[12.5px] leading-relaxed text-muted">
              <strong className="text-ink-soft">AUTO</strong> asks Google Earth Engine first and
              falls back to the Sentinel-backed satellite route. <strong className="text-ink-soft">GEE</strong>{" "}
              still degrades rather than failing, and <strong className="text-ink-soft">AGRO</strong>{" "}
              skips Earth Engine entirely.
            </p>
            {gee && (
              <ToneBlock tone={gee.available ? "good" : "warn"} icon="satellite" title={gee.available ? "Earth Engine configured" : "Earth Engine unavailable — fallback active"}>
                {gee.available
                  ? `Project ${gee.project_id ?? "not named"} · key ${gee.api_key_configured ? "present" : "absent"}.`
                  : "Analysis is served by the Sentinel-2 agromonitoring path; the panel labels the source per run."}
              </ToneBlock>
            )}
          </Card>
        </div>

        <div className="space-y-5">
          <Card title="Interface" icon="globe" meta={lang.toUpperCase()} bodyClassName="card-body space-y-3.5">
            <Segmented
              value={theme}
              onChange={(next) => update({ theme: next as Theme })}
              options={[
                { value: "light", label: "LIGHT" },
                { value: "dark", label: "DARK" },
              ]}
            />
            <button type="button" className="btn btn-ghost w-full" onClick={toggleTheme}>
              <Icon name={theme === "dark" ? "sun" : "moon"} size={15} />
              Switch to {theme === "dark" ? "light" : "dark"} grid
            </button>

            <label className="block">
              <span className="tl mb-1.5 block">LANGUAGE</span>
              <select
                className="field"
                value={lang}
                onChange={(event) => update({ lang: event.target.value as Lang })}
              >
                {LANGUAGES.map((entry) => (
                  <option key={entry.code} value={entry.code}>
                    {entry.label} · {entry.coverage}% covered
                  </option>
                ))}
              </select>
            </label>
            <p className="text-[11.5px] leading-relaxed text-faint">
              The dictionary was ported from the legacy frontend. Anything without a string in every
              locale stays English rather than showing a half-translated screen — the advisor is asked
              to answer in whichever language you pick.
            </p>
          </Card>

          <Card title="On This Device" icon="layers" meta="localStorage" bodyClassName="card-body space-y-1">
            <KeyValue label="Fields registered" value={farms.length} />
            <KeyValue label="Selected field" value={settings.selectedFarmId || "—"} mono={false} />
            <KeyValue label="Backend" value={settings.apiBaseUrl} mono={false} />
            <KeyValue label="Token" value={settings.authToken ? `${settings.authToken.length} chars` : "none"} mono={false} />
            <KeyValue label="Centre" value={`${settings.lat.toFixed(4)}, ${settings.lon.toFixed(4)}`} />
            <KeyValue label="Keys" value="smartHarvest*" mono={false} />
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => void reloadFarms()}
              >
                <Icon name="refresh" size={15} />
                Re-read fields
              </button>
              <button type="button" className="btn btn-ghost" onClick={resetDefaults}>
                <Icon name="trash" size={15} />
                Reset
              </button>
            </div>
          </Card>

          <Card title="CORS Allow-List" icon="shield" bodyClassName="card-body space-y-2.5">
            <p className="text-[12.5px] leading-relaxed text-muted">
              This app runs on port 5500 and calls the backend on 8000, so the origin has to be
              registered server-side.
            </p>
            <pre className="overflow-x-auto rounded-lg border border-line bg-sunken p-3 font-mono text-[11px] leading-relaxed text-ink-soft">
{`# backend/app/main.py
"http://localhost:5500",
"http://127.0.0.1:5500",`}
            </pre>
            {probeError && !online && (
              <ToneBlock tone="warn" icon="alert" title="If the browser blocks the call">
                Re-start uvicorn after editing <code>main.py</code>; the allow-list is read at
                startup, so a running server keeps the old origins.
              </ToneBlock>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
