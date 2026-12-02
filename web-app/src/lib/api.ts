/**
 * Typed client for the Smart Harvest FastAPI backend.
 *
 * Runs exclusively in the browser: the backend authenticates with a Firebase
 * ID token that the user supplies on the Settings screen, so there is no
 * server-side secret to keep out of the bundle.
 *
 * Every method resolves the unwrapped payload — the backend returns
 * `{ success, data }` for most routes but a bare object for `/iot/*`, so
 * `unwrap()` handles both shapes the same way the legacy frontend did.
 */

import type {
  AppNotification,
  BoundaryRecord,
  ChatReply,
  Crop,
  CropGuidance,
  Diagnosis,
  Farm,
  FarmAlert,
  FarmOverview,
  FarmReport,
  GeoJSONPolygon,
  GeeStatus,
  HealthStatus,
  NdviAnalysis,
  NdviTimeseriesPoint,
  Recommendation,
  SeasonComparison,
  SoilReading,
  WeatherAdvice,
  WeatherReport,
  YieldBundle,
} from "./types";
import type { Lang } from "./translations";

export interface ApiConfig {
  baseUrl: string;
  authToken: string;
  /**
   * Fired when the backend answers 401 for the stored token. A Firebase ID
   * token lives one hour, so the one pasted into Settings always expires
   * mid-session — and continuing to send it 401s every authenticated screen,
   * which is worse than sending nothing: the backend serves its local dev user
   * to a request with no Authorization header when ALLOW_DEV_AUTH is on.
   */
  onStaleToken?: () => void;
}

/** `GET /weather/open-meteo/search` — the client already picks the best match. */
export interface GeocodeMatch {
  name?: string;
  latitude?: number;
  longitude?: number;
  country?: string;
  admin1?: string;
  timezone?: string;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status = 0) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

function unwrap(json: unknown): unknown {
  if (json && typeof json === "object" && "data" in json) {
    return (json as { data: unknown }).data;
  }
  return json;
}

/**
 * Retry a call with a linear backoff.
 *
 * Only the Open-Meteo-backed routes use this. They are the one part of the
 * platform that depends on a third party we do not control, and it fails
 * transiently — during a ten-page runtime sweep two of them came back 502 with
 * the backend's "Network error fetching forecast" while a direct retry
 * immediately returned 200. Without this the screen renders empty on a hiccup
 * that the farmer cannot distinguish from an outage; the error still surfaces
 * if every attempt fails.
 */
async function withRetry<T>(fn: () => Promise<T>, attempts = 3, stepMs = 700): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      return await fn();
    } catch (caught) {
      lastError = caught;
      if (attempt < attempts - 1) {
        await new Promise((resolve) => setTimeout(resolve, stepMs * (attempt + 1)));
      }
    }
  }
  throw lastError instanceof Error ? lastError : new ApiError("The weather upstream did not respond.");
}

export function createApi(config: ApiConfig) {
  const base = config.baseUrl.replace(/\/+$/, "");

  async function request<T>(
    path: string,
    init: RequestInit = {},
  ): Promise<T> {
    const headers = new Headers(init.headers);
    if (config.authToken) headers.set("Authorization", `Bearer ${config.authToken}`);
    if (init.body && !(init.body instanceof FormData)) {
      headers.set("Content-Type", "application/json");
    }

    let response: Response;
    try {
      response = await fetch(`${base}${path}`, { ...init, headers });
    } catch {
      throw new ApiError(
        `Cannot reach the backend at ${base}. Start it with: uvicorn app.main:app --port 8000`,
      );
    }

    if (!response.ok) {
      const body = await response.json().catch(() => ({} as Record<string, unknown>));
      const detail =
        (typeof body.detail === "string" && body.detail) ||
        (typeof body.message === "string" && body.message) ||
        `Request failed with status ${response.status}`;
      if (response.status === 401) config.onStaleToken?.();
      throw new ApiError(detail, response.status);
    }

    if (response.status === 204) return undefined as T;
    return unwrap(await response.json()) as T;
  }

  return {
    health: () => request<HealthStatus>("/api/v1/health"),

    farms: () =>
      request<Farm[] | { farms?: Farm[]; data?: Farm[] }>("/api/v1/farms").then((raw) => {
        if (Array.isArray(raw)) return raw;
        return raw?.farms ?? raw?.data ?? [];
      }),

    saveBoundary: (payload: {
      farmId: string;
      geometry: GeoJSONPolygon;
      farmName?: string;
      cropType?: string;
    }) =>
      request<BoundaryRecord>("/api/v1/farms/boundary", {
        method: "POST",
        // The schema field is snake_case `farm_id`; the rest of the body is
        // camelCase. Both spellings are sent so the route keeps working if
        // either side is normalised later.
        body: JSON.stringify({
          farm_id: payload.farmId,
          farmId: payload.farmId,
          geometry: payload.geometry,
          farmName: payload.farmName,
          cropType: payload.cropType,
        }),
      }),

    /** Always resolves — the backend falls back to a default Mandya polygon. */
    farmBoundary: (farmId: string) =>
      request<BoundaryRecord>(`/api/v1/farms/${farmId}/boundary`),

    farmOverview: (farmId: string) =>
      request<FarmOverview>(`/api/v1/farms/${farmId}/overview`),

    crops: (farmId: string) =>
      request<Crop[] | { crops?: Crop[] }>(`/api/v1/farms/${farmId}/crops`).then((raw) =>
        Array.isArray(raw) ? raw : raw?.crops ?? [],
      ),

    farmAlerts: (farmId: string) =>
      request<FarmAlert[] | { alerts?: FarmAlert[] }>(`/api/v1/farms/${farmId}/alerts`).then(
        (raw) => (Array.isArray(raw) ? raw : raw?.alerts ?? []),
      ),

    markFarmAlertRead: (farmId: string, alertId: string) =>
      request<FarmAlert>(`/api/v1/farms/${farmId}/alerts/${alertId}/read`, { method: "PATCH" }),

    geeStatus: () => request<GeeStatus>("/api/v1/gee/status"),

    /**
     * NDVI over the selected field.
     *
     * `auto` mirrors the legacy behaviour: try Google Earth Engine, then fall
     * back to the Agromonitoring-backed satellite route. An explicit `gee`
     * selection also degrades to the fallback rather than showing a dead panel.
     */
    analyzeNdvi: async (
      farmId: string,
      source: "auto" | "gee" | "agro",
      days = 90,
    ): Promise<NdviAnalysis> => {
      const endDate = new Date().toISOString().slice(0, 10);
      const startDate = new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10);
      const body = JSON.stringify({ farmId, startDate, endDate });
      const gee = () =>
        request<NdviAnalysis>("/api/v1/gee/ndvi", { method: "POST", body });
      const agro = () =>
        request<NdviAnalysis>("/api/v1/satellite/ndvi", { method: "POST", body });

      if (source === "agro") return agro();
      if (source === "gee") {
        try {
          return await gee();
        } catch {
          return agro();
        }
      }
      try {
        return await gee();
      } catch {
        return agro();
      }
    },

    ndviTimeseries: (farmId: string, days = 180) => {
      const endDate = new Date().toISOString().slice(0, 10);
      const startDate = new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10);
      return request<{ timeseries?: NdviTimeseriesPoint[] }>(
        `/api/v1/gee/ndvi/timeseries/${farmId}?startDate=${startDate}&endDate=${endDate}`,
      ).then((raw) => raw?.timeseries ?? []);
    },

    weather: (lat: number, lon: number, location?: string) =>
      withRetry(() =>
        request<WeatherReport>(
          `/api/v1/weather/open-meteo/forecast?lat=${lat}&lon=${lon}` +
            (location ? `&location=${encodeURIComponent(location)}` : ""),
        ),
      ),

    weatherByName: (name: string) =>
      withRetry(() =>
        request<WeatherReport>(
          `/api/v1/weather/open-meteo/location?name=${encodeURIComponent(name)}`,
        ),
      ),

    /** The geocoding client returns the single best match, not a list. */
    geocode: (name: string) =>
      withRetry(() =>
        request<GeocodeMatch | GeocodeMatch[]>(
          `/api/v1/weather/open-meteo/search?name=${encodeURIComponent(name)}`,
        ).then((raw) => (Array.isArray(raw) ? (raw[0] ?? null) : raw)),
      ),

    soil: (lat: number, lon: number) =>
      request<SoilReading>(`/api/v1/iot/latest?lat=${lat}&lon=${lon}`),

    soilHistory: (lat: number, lon: number, hours = 24) =>
      request<{ readings?: SoilReading[] }>(
        `/api/v1/iot/history?lat=${lat}&lon=${lon}&hours=${hours}`,
      ).then((raw) => raw?.readings ?? []),

    diseaseHistory: (farmId?: string) =>
      request<Diagnosis[] | { history?: Diagnosis[] }>(
        `/api/v1/disease/history${farmId ? `?farmId=${encodeURIComponent(farmId)}` : ""}`,
      ).then((raw) => (Array.isArray(raw) ? raw : raw?.history ?? [])),

    recommendations: (farmId: string) =>
      request<Recommendation>(`/api/v1/recommendations/farm/${farmId}`),

    report: (farmId: string) =>
      request<FarmReport>(`/api/v1/reports/farm/${farmId}`),

    notifications: () =>
      request<AppNotification[] | { notifications?: AppNotification[] }>(
        "/api/v1/notifications",
      ).then((raw) => (Array.isArray(raw) ? raw : raw?.notifications ?? [])),

    markNotificationRead: (id: string) =>
      request<AppNotification>(`/api/v1/notifications/${id}/read`, { method: "PATCH" }),

    analyzeLeaf: (file: File, opts: { cropType?: string; farmId?: string } = {}) => {
      const form = new FormData();
      form.append("image", file);
      if (opts.cropType) form.append("cropType", opts.cropType);
      if (opts.farmId) form.append("farmId", opts.farmId);
      return request<Diagnosis>("/api/v1/disease/analyze", {
        method: "POST",
        body: form,
      });
    },

    /**
     * `POST /chatbot/ask`.
     *
     * `history` is sent oldest-first so the LLM sees the whole conversation;
     * alternating user/assistant roles matter — flattening everything to
     * "assistant" makes the model mirror its own prior answers back.
     * `language` maps to the backend's locale→language-name table, so a
     * Kannada session gets a Kannada answer.
     */
    askChatbot: (message: string, opts: { farmId?: string; history?: { role: "user" | "assistant"; content: string }[]; language?: Lang } = {}) =>
      request<ChatReply>("/api/v1/chatbot/ask", {
        method: "POST",
        body: JSON.stringify({
          message,
          farmId: opts.farmId,
          language: opts.language ?? "en",
          history: (opts.history ?? []).map((entry) => ({ role: entry.role, content: entry.content })),
        }),
      }),

    /** Last-year vs this-year NDVI for the same calendar window. */
    seasonComparison: (farmId: string, windowDays = 180) =>
      request<SeasonComparison>(`/api/v1/gee/ndvi/season/${farmId}?windowDays=${windowDays}`),

    /** Model-driven yield prediction for a farm (gathers NDVI/weather/soil server-side). */
    predictYield: (farmId: string) =>
      request<YieldBundle>(`/api/v1/yield/predict/${farmId}`, { method: "POST", body: "{}" }),

    yieldModel: () => request<Record<string, unknown>>("/api/v1/yield/model"),

    yieldHistory: (farmId: string) =>
      request<{ farmId: string; seasons: YieldSeasonRecord[]; count: number }>(
        `/api/v1/yield/history/${farmId}`,
      ).then((raw) => raw?.seasons ?? []),

    recordYield: (farmId: string, actualTHa: number, season?: string) =>
      request<{ recorded: unknown; training: string }>(`/api/v1/yield/record/${farmId}`, {
        method: "PUT",
        body: JSON.stringify({ actualTHa, season }),
      }),

    /** Per-crop agronomic guidance from the knowledge base. */
    cropGuidance: (cropType: string) =>
      request<CropGuidance>(`/api/v1/recommendations/crop/${encodeURIComponent(cropType)}`),

    /** Weather/temperature/soil/rain advice rules for raw coordinates. */
    weatherAdvice: (lat: number, lon: number, crop?: string) =>
      withRetry(() =>
        request<WeatherAdvice>(
          `/api/v1/weather/advice?lat=${lat}&lon=${lon}` +
            (crop ? `&crop=${encodeURIComponent(crop)}` : ""),
        ),
      ),
  };
}

/** One season row in the yield history store. */
export interface YieldSeasonRecord {
  season?: string;
  crop?: string;
  kind: "prediction" | "actual";
  predictedTHa?: number | null;
  actualTHa?: number | null;
  potentialTHa?: number | null;
  createdAt?: string;
}

export type Api = ReturnType<typeof createApi>;
