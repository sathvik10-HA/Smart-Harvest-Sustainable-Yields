/**
 * Normalises the backend's mixed camelCase / snake_case payloads into the
 * single spelling each consumer expects. Keeping this in one module means a
 * route that changes its key style is a one-file fix instead of a hunt across
 * every page.
 */

import type {
  AppNotification,
  Diagnosis,
  Farm,
  FarmAlert,
  NdviAnalysis,
  NdviTimeseriesPoint,
  Recommendation,
} from "./types";

export const first = <T>(...values: (T | undefined | null)[]): T | undefined => {
  for (const value of values) if (value !== undefined && value !== null) return value;
  return undefined;
};

export function farmIdOf(farm: Farm): string {
  return first(farm.id, farm.farmId, "") ?? "";
}

export function farmNameOf(farm: Farm): string {
  return first(farm.name, farm.farmName, "Unnamed field") ?? "Unnamed field";
}

export function farmCropOf(farm: Farm): string {
  return first(farm.crop, farm.cropType, farm.crop_type, "—") ?? "—";
}

export function farmAreaOf(farm: Farm): number {
  return Number(first(farm.area, farm.area_ha, farm.areaHectares, 0) ?? 0);
}

export function farmStageOf(farm: Farm): string {
  return first(farm.growthStage, farm.growth_stage, "—") ?? "—";
}

/** Notification documents key themselves on `notificationId`, alerts on `alertId`. */
export function notifIdOf(n: AppNotification): string {
  return first(n.notificationId, n.id, n.timestamp ?? n.createdAt ?? "notif") ?? "notif";
}

export function isRead(item: { read?: boolean; isRead?: boolean }): boolean {
  return Boolean(first(item.read, item.isRead, false));
}

export function alertIdOf(a: FarmAlert): string {
  return first(a.alertId, a.id, a.createdAt ?? "alert") ?? "alert";
}

export function diagnosisTitleOf(d: Diagnosis): string {
  return first(d.prediction, d.disease, d.disease_name, "Unidentified") ?? "Unidentified";
}

/** The model returns 0–1 or 0–100 depending on which code path produced it. */
export function confidencePctOf(d: Diagnosis): number {
  const pct = first(d.confidence_pct, undefined);
  if (pct !== undefined) return Number(pct);
  const raw = Number(first(d.confidence, 0) ?? 0);
  return raw <= 1 ? raw * 100 : raw;
}

export function meanNdviOf(a: NdviAnalysis): number {
  return Number(first(a.meanNDVI, a.mean_ndvi, 0) ?? 0);
}

export function statusOf(a: NdviAnalysis): string {
  return first(a.status, "Analyzed") ?? "Analyzed";
}

/** `Simulated`, `Google Earth Engine`, `Agromonitoring` … mapped to a short badge. */
export function sourceLabelOf(dataSource?: string): {
  label: string;
  tone: "good" | "warn" | "info";
} {
  const src = (dataSource ?? "").toLowerCase();
  if (src.includes("earth engine")) return { label: "GEE", tone: "good" };
  if (src.includes("simulated") || src.includes("synthetic"))
    return { label: "SIMULATED", tone: "warn" };
  if (src.includes("sentinel") || src.includes("agromonitoring"))
    return { label: "SENTINEL-2", tone: "info" };
  return { label: src ? "LIVE" : "STANDBY", tone: "info" };
}

export function timeseriesMean(p: NdviTimeseriesPoint): number {
  return Number(first(p.mean_ndvi, p.meanNDVI, 0) ?? 0);
}

export function recommendationsOf(r: Recommendation | null): {
  label: string;
  text: string;
}[] {
  if (!r) return [];
  const rows = [
    { label: "Irrigation", text: first(r.irrigationAdvice, r.irrigation_advice, "") ?? "" },
    { label: "Fertilizer", text: first(r.fertilizerAdvice, r.fertilizer_advice, "") ?? "" },
    { label: "Disease", text: first(r.diseaseAdvice, r.disease_advice, "") ?? "" },
    { label: "Weather", text: first(r.weatherAdvice, r.weather_advice, "") ?? "" },
    { label: "Field hygiene", text: first(r.generalAdvice, r.general_advice, "") ?? "" },
  ];
  return rows.filter((row) => row.text.trim().length > 0);
}

/** Severity strings are free-form and mixed-case across routes — fold onto a tone. */
export function severityTone(severity?: string): "good" | "warn" | "bad" | "info" {
  const s = (severity ?? "").toLowerCase();
  if (/(severe|critical|high|urgent|red|danger)/.test(s)) return "bad";
  if (/(moderate|medium|watch|caution|yellow|warning)/.test(s)) return "warn";
  if (/(healthy|low|clear|good|safe|ok)/.test(s)) return "good";
  return "info";
}

/** NDVI → agronomic status, used wherever a raw index needs a word. */
export function ndviStatus(value: number): { label: string; tone: "good" | "warn" | "bad" } {
  if (value >= 0.6) return { label: "Dense canopy", tone: "good" };
  if (value >= 0.3) return { label: "Moderate vigour", tone: "warn" };
  return { label: "Crop stress", tone: "bad" };
}

/**
 * GeoJSON ring → the `[lat, lon]` pairs Leaflet wants.
 * Coordinates arrive as `[longitude, latitude]` and the ring is closed, so the
 * duplicate trailing vertex is dropped.
 */
export function ringToLatLngs(ring: number[][]): [number, number][] {
  const pts = ring.map(([lon, lat]) => [lat, lon] as [number, number]);
  if (pts.length > 1) {
    const [firstPt] = pts;
    const lastPt = pts[pts.length - 1];
    if (firstPt && lastPt && firstPt[0] === lastPt[0] && firstPt[1] === lastPt[1]) pts.pop();
  }
  return pts;
}

export function centroidOf(ring: number[][]): [number, number] {
  const pts = ringToLatLngs(ring);
  if (!pts.length) return [0, 0];
  const sum = pts.reduce((acc, [lat, lon]) => [acc[0] + lat, acc[1] + lon], [0, 0]);
  return [sum[0] / pts.length, sum[1] / pts.length];
}

/**
 * Timestamps arrive as ISO strings, but the routes are not uniform about the
 * offset — the IoT history endpoint used to append a literal `Z` onto a stamp
 * that already ended `+00:00`, and `new Date("…+00:00Z")` is `NaN`.
 *
 * Every formatted timestamp goes through here so an unparseable stamp degrades
 * to the raw string (or an em dash) instead of printing "Invalid Date".
 */
export function dateOf(value?: string | number | Date | null): Date | null {
  if (value === undefined || value === null || value === "") return null;
  const candidate = new Date(value);
  return Number.isNaN(candidate.getTime()) ? null : candidate;
}

export type StampFormat =
  | "clock"
  | "date"
  | "datetime"
  | "datetime24"
  | "monthDay"
  | "weekday";

/**
 * Locale-formatted stamp. Falls back to the untouched value when the backend
 * sent something unparsable — better an odd string than a lie about the clock.
 */
export function stampText(
  value: string | number | null | undefined,
  format: StampFormat = "datetime",
  fallback = "—",
): string {
  const date = dateOf(value);
  if (!date) return value === undefined || value === null || value === "" ? fallback : String(value);
  switch (format) {
    case "clock":
      return date.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
    case "date":
      return date.toLocaleDateString("en-IN");
    case "datetime24":
      return date.toLocaleString("en-IN", { hour12: false });
    case "monthDay":
      return date.toLocaleDateString("en-IN", { month: "short", day: "numeric" });
    case "weekday":
      return date.toLocaleDateString("en-IN", { weekday: "short" });
    default:
      return date.toLocaleString("en-IN");
  }
}

/** WeatherAPI/Open-Meteo emoji glyphs → a consistent inline-SVG icon key. */
export function weatherIconKey(icon?: string, condition?: string): string {
  const haystack = `${icon ?? ""} ${condition ?? ""}`.toLowerCase();
  if (haystack.includes("thunder")) return "storm";
  if (haystack.includes("snow") || haystack.includes("sleet")) return "snow";
  if (haystack.includes("rain") || haystack.includes("drizzle") || haystack.includes("shower"))
    return "rain";
  if (haystack.includes("mist") || haystack.includes("fog") || haystack.includes("haze"))
    return "mist";
  if (haystack.includes("cloud") || haystack.includes("overcast")) return "cloud";
  if (haystack.includes("clear") || haystack.includes("sun")) return "sun";
  return "sun";
}
