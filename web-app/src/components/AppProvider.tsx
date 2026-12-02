'use client';

/**
 * Global client state: backend connection settings, the selected field, theme
 * and transient toasts.
 *
 * Settings deliberately reuse the `smartHarvest*` localStorage keys written by
 * the legacy frontend so an existing user's API URL, token and coordinates
 * carry over without re-entry.
 *
 * Nothing here renders until `hydrated` flips true. Reading localStorage
 * during the first render would make the server HTML and the client DOM
 * disagree, which React 19 surfaces as a hydration error.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { createApi, type Api } from "@/lib/api";
import { translate, type Lang } from "@/lib/translations";
import type { Farm } from "@/lib/types";
import { farmIdOf } from "@/lib/normalize";

const KEY = "smartHarvest";

export type NdviSource = "auto" | "gee" | "agro";
export type Theme = "light" | "dark";

interface Settings {
  apiBaseUrl: string;
  authToken: string;
  lat: number;
  lon: number;
  locationName: string;
  selectedFarmId: string;
  ndviSource: NdviSource;
  theme: Theme;
  lang: Lang;
}

const DEFAULTS: Settings = {
  apiBaseUrl: "http://127.0.0.1:8000",
  authToken: "",
  lat: 12.5218,
  lon: 76.8951,
  locationName: "Mandya, Karnataka",
  selectedFarmId: "",
  ndviSource: "auto",
  theme: "light",
  lang: "en",
};

const DEMO_FARM: Farm = {
  id: "demo-mandya-field",
  farmId: "demo-mandya-field",
  name: "Mandya Field #1",
  farmName: "Mandya Field #1",
  location: "Mandya, Karnataka",
  crop: "Rice (Paddy)",
  cropType: "Rice (Paddy)",
  area: 3.4,
  area_ha: 3.4,
  latitude: 12.5218,
  longitude: 76.8951,
  growthStage: "Vegetative",
  boundary: {
    type: "Polygon",
    coordinates: [[
      [76.8928, 12.5188],
      [76.8981, 12.5188],
      [76.8981, 12.5248],
      [76.8928, 12.5248],
      [76.8928, 12.5188],
    ]],
  },
};

export interface Toast {
  id: number;
  text: string;
  tone: "info" | "good" | "warn" | "bad";
}

interface AppValue {
  settings: Settings;
  ready: boolean;
  update: (patch: Partial<Settings>) => void;
  api: Api;
  farms: Farm[];
  farmsError: string | null;
  farmsLoading: boolean;
  reloadFarms: () => Promise<boolean>;
  farm: Farm | null;
  selectFarm: (id: string) => void;
  theme: Theme;
  toggleTheme: () => void;
  lang: Lang;
  /** Translates a dot-namespaced key, falling back to English. */
  t: (key: string) => string;
  online: boolean;
  toasts: Toast[];
  toast: (text: string, tone?: Toast["tone"]) => void;
  dismissToast: (id: number) => void;
}

const AppContext = createContext<AppValue | null>(null);

export function useApp(): AppValue {
  const value = useContext(AppContext);
  if (!value) throw new Error("useApp must be used inside <AppProvider>");
  return value;
}

/**
 * Drops a stored token whose own `exp` claim is already in the past.
 *
 * Firebase ID tokens live for an hour; localStorage does not expire with them.
 * Reload the app the next morning and every request leaves with a dead token, so
 * the browser logs a 401 for each endpoint before the app notices and clears it.
 * Reading the claim here proves nothing — no signature, no trust — it can only
 * produce a *faster* rejection, and the server still judges every request that
 * is actually sent. A token this function cannot parse is kept as-is.
 */
function unexpiredToken(raw: string | null): string {
  if (!raw) return "";
  const payload = raw.split(".")[1];
  if (!payload) return raw;
  try {
    const claims = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/")));
    return typeof claims.exp === "number" && claims.exp * 1000 <= Date.now() ? "" : raw;
  } catch {
    return raw;
  }
}

function readStored(): Settings {
  if (typeof window === "undefined") return DEFAULTS;
  const pick = (key: string) => {
    try {
      return window.localStorage.getItem(`${KEY}${key}`);
    } catch {
      return null;
    }
  };
  return {
    apiBaseUrl: pick("ApiBaseUrl") ?? DEFAULTS.apiBaseUrl,
    authToken: unexpiredToken(pick("AuthToken")),
    lat: Number(pick("WeatherLat") ?? DEFAULTS.lat),
    lon: Number(pick("WeatherLon") ?? DEFAULTS.lon),
    locationName: pick("LocationName") ?? DEFAULTS.locationName,
    selectedFarmId: pick("SelectedFarmId") ?? DEFAULTS.selectedFarmId,
    ndviSource: (pick("NdviSource") as NdviSource) ?? DEFAULTS.ndviSource,
    theme: (pick("Theme") as Theme) ?? DEFAULTS.theme,
    // `smartHarvestLang` is the key the legacy i18n engine already wrote.
    lang: readLegacyLang() ?? DEFAULTS.lang,
  };
}

function readLegacyLang(): Lang | null {
  try {
    return (window.localStorage.getItem("smartHarvestLang") as Lang) || null;
  } catch {
    return null;
  }
}

function persist(settings: Settings) {
  try {
    window.localStorage.setItem(`${KEY}ApiBaseUrl`, settings.apiBaseUrl);
    window.localStorage.setItem(`${KEY}AuthToken`, settings.authToken);
    window.localStorage.setItem(`${KEY}WeatherLat`, String(settings.lat));
    window.localStorage.setItem(`${KEY}WeatherLon`, String(settings.lon));
    window.localStorage.setItem(`${KEY}LocationName`, settings.locationName);
    window.localStorage.setItem(`${KEY}SelectedFarmId`, settings.selectedFarmId);
    window.localStorage.setItem(`${KEY}NdviSource`, settings.ndviSource);
    window.localStorage.setItem(`${KEY}Theme`, settings.theme);
    // Written under the legacy key too so both frontends agree on language.
    window.localStorage.setItem("smartHarvestLang", settings.lang);
  } catch {
    /* private mode / quota — settings stay in memory for the session */
  }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(DEFAULTS);
  const [ready, setReady] = useState(false);
  const [farms, setFarms] = useState<Farm[]>([]);
  const [farmsError, setFarmsError] = useState<string | null>(null);
  const [farmsLoading, setFarmsLoading] = useState(false);
  const [online, setOnline] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const toastSeq = useRef(0);

  /* ── hydrate from localStorage, then mirror theme onto <html> ── */
  useEffect(() => {
    setSettings(readStored());
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    document.documentElement.dataset.theme = settings.theme;
    document.documentElement.lang = settings.lang;
    persist(settings);
  }, [settings, ready]);

  const update = useCallback((patch: Partial<Settings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  /* ── toasts ── */
  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback(
    (text: string, tone: Toast["tone"] = "info") => {
      const id = ++toastSeq.current;
      setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
      window.setTimeout(() => dismissToast(id), 4600);
    },
    [dismissToast],
  );

  /* ── api client ── */
  // A Firebase ID token expires an hour after it is minted, so the one pasted
  // into Settings goes stale mid-session. The backend rejects a stale token but
  // serves the local dev user to a request with no Authorization header, so the
  // token is dropped on the first 401 and the farmer is told what happened.
  const staleTokenWarned = useRef<string | null>(null);

  const handleStaleToken = useCallback(() => {
    if (staleTokenWarned.current !== settings.authToken) {
      staleTokenWarned.current = settings.authToken;
      toast(
        "Expired Firebase token cleared — running as the local dev user. Paste a fresh token in Settings to use your own account.",
        "warn",
      );
    }
    setSettings((prev) => (prev.authToken ? { ...prev, authToken: "" } : prev));
  }, [settings.authToken, toast]);

  const api = useMemo(
    () =>
      createApi({
        baseUrl: settings.apiBaseUrl,
        authToken: settings.authToken,
        onStaleToken: handleStaleToken,
      }),
    [settings.apiBaseUrl, settings.authToken, handleStaleToken],
  );

  /* ── farms + backend liveness ── */
  const reloadFarms = useCallback(async () => {
    setFarmsLoading(true);
    try {
      const list = await api.farms();
      setFarms(list);
      setFarmsError(null);
      setOnline(true);
      return true;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to load farms";
      setFarmsError(message);
      setFarms((current) => (current.length ? current : [DEMO_FARM]));
      setOnline(false);
      return false;
    } finally {
      setFarmsLoading(false);
    }
  }, [api]);

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    void (async () => {
      try {
        await api.health();
        if (!cancelled) setOnline(true);
      } catch {
        if (!cancelled) setOnline(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [api, ready]);

  useEffect(() => {
    if (!ready) return;
    void reloadFarms();
  }, [ready, reloadFarms]);

  /* Fall back to the first field when a stored selection no longer exists. */
  useEffect(() => {
    if (!farms.length) return;
    const stillValid = farms.some((f) => farmIdOf(f) === settings.selectedFarmId);
    if (!stillValid) update({ selectedFarmId: farmIdOf(farms[0]) });
  }, [farms, settings.selectedFarmId, update]);

  const farm = useMemo(
    () => farms.find((f) => farmIdOf(f) === settings.selectedFarmId) ?? null,
    [farms, settings.selectedFarmId],
  );

  const toggleTheme = useCallback(() => {
    setSettings((prev) => ({ ...prev, theme: prev.theme === "dark" ? "light" : "dark" }));
  }, []);

  const t = useCallback((key: string) => translate(settings.lang, key), [settings.lang]);

  const value: AppValue = {
    settings,
    ready,
    update,
    api,
    farms,
    farmsError,
    farmsLoading,
    reloadFarms,
    farm,
    selectFarm: (id) => update({ selectedFarmId: id }),
    theme: settings.theme,
    toggleTheme,
    lang: settings.lang,
    t,
    online,
    toasts,
    toast,
    dismissToast,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
