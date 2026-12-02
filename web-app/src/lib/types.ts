/**
 * Response contracts for the Smart Harvest FastAPI backend.
 *
 * The backend wraps most payloads as `{ success, data, message }`, but a few
 * routes (notably `/iot/*`) return bare objects, so the client unwraps `data`
 * only when it is present. Field naming is inconsistent across services — the
 * older Python layers emit snake_case while the GEE/Sentinel layers emit
 * camelCase — so both spellings are declared optional here and reconciled in
 * `lib/normalize.ts` rather than at every call site.
 */

export interface Farm {
  id?: string;
  farmId?: string;
  name?: string;
  farmName?: string;
  location?: string;
  crop?: string;
  cropType?: string;
  crop_type?: string;
  area?: number;
  area_ha?: number;
  areaHectares?: number;
  latitude?: number;
  longitude?: number;
  growthStage?: string;
  growth_stage?: string;
  sowingDate?: string;
  harvestDate?: string;
  expectedHarvestDate?: string;
  boundary?: GeoJSONPolygon;
}

/** `GET /farms/{id}/boundary` — a bare object, and always non-empty. */
export interface BoundaryRecord {
  farm_id?: string;
  geometry: GeoJSONPolygon;
  area_hectares?: number;
  area_acres?: number;
  perimeter_meters?: number;
  farmName?: string;
  cropType?: string;
  status?: string;
}

export interface Crop {
  cropId?: string;
  id?: string;
  farmId?: string;
  cropName?: string;
  cropType?: string;
  variety?: string;
  growthStage?: string;
  sowingDate?: string;
  expectedHarvestDate?: string;
}

export interface FarmOverview {
  farm?: Farm;
  crops?: Crop[];
  sensorData?: Record<string, unknown>[];
  alerts?: FarmAlert[];
  satelliteHistory?: Record<string, unknown>[];
  summary?: {
    totalCrops?: number;
    unreadAlerts?: number;
    latestSensor?: SoilReading | null;
    latestNdvi?: number | null;
  };
}

export interface GeoJSONPolygon {
  type: "Polygon";
  coordinates: number[][][];
}

export interface NdviZone {
  label: string;
  percentage: number;
  color: string;
}

export interface NdviAnalysis {
  analysisId?: string;
  farmId?: string;
  meanNDVI?: number;
  mean_ndvi?: number;
  minNDVI?: number;
  maxNDVI?: number;
  healthyPercent?: number;
  moderatePercent?: number;
  stressPercent?: number;
  observationDate?: string;
  status?: string;
  cloudCoverage?: number;
  imageCount?: number;
  satellite?: string;
  dataSource?: string;
  resolution?: string;
  bands?: string;
  tileUrls?: Record<string, string>;
  imageUrls?: Record<string, string>;
  bbox?: [[number, number], [number, number]];
  zones?: NdviZone[];
  boundary?: GeoJSONPolygon;
  createdAt?: string;
}

export interface NdviTimeseriesPoint {
  date: string;
  mean_ndvi?: number;
  meanNDVI?: number;
  min_ndvi?: number;
  max_ndvi?: number;
}

export interface WeatherCurrent {
  temperature?: number;
  humidity?: number;
  windSpeed?: number;
  condition?: string;
  icon?: string;
  weatherCode?: number;
  time?: string;
}

export interface WeatherDay {
  date: string;
  temperatureMax?: number;
  temperatureMin?: number;
  precipitationSum?: number;
  condition?: string;
  icon?: string;
}

export interface WeatherAlert {
  type?: string;
  severity?: string;
  message?: string;
  title?: string;
}

export interface WeatherReport {
  location?: string;
  latitude?: number;
  longitude?: number;
  timezone?: string;
  current?: WeatherCurrent;
  forecast?: WeatherDay[];
  alerts?: WeatherAlert[];
}

/**
 * One agronomic advisory from the IoT service. These are objects, not strings —
 * rendering one directly trips React's "objects are not valid as a child".
 */
export interface SensorAdvisory {
  type?: string;
  title?: string;
  message?: string;
}

export interface SoilReading {
  soil_moisture_pct?: number;
  soil_temp_c?: number;
  soil_ph?: number;
  air_humidity_pct?: number;
  air_temp_c?: number;
  soil_nitrogen_ppm?: number;
  soil_phosphorus_ppm?: number;
  soil_potassium_ppm?: number;
  weather_condition?: string;
  rainfall_last_hour_mm?: number;
  advisories?: SensorAdvisory[];
  source?: string;
  derived_from?: string;
  timestamp?: string;
}

export interface Diagnosis {
  analysisId?: string;
  farmId?: string;
  crop?: string;
  cropType?: string;
  disease?: string;
  disease_name?: string;
  prediction?: string;
  scientific_name?: string;
  is_healthy?: boolean;
  confidence?: number;
  confidence_pct?: number;
  severity?: string;
  symptoms?: string;
  organic_treatment?: string;
  organicTreatment?: string;
  chemical_treatment?: string;
  chemicalTreatment?: string;
  preventive_actions?: string[];
  top_predictions?: { disease?: string; crop?: string; confidence?: number }[];
  imageUrl?: string;
  message?: string;
  createdAt?: string;
}

export interface ChatReply {
  reply?: string;
  response?: string;
  answer?: string;
  farmId?: string;
  model?: string;
  language?: string;
  grounded?: boolean;
  timestamp?: string;
}

export interface Recommendation {
  farmId?: string;
  irrigationAdvice?: string;
  irrigation_advice?: string;
  fertilizerAdvice?: string;
  fertilizer_advice?: string;
  diseaseAdvice?: string;
  disease_advice?: string;
  weatherAdvice?: string;
  weather_advice?: string;
  generalAdvice?: string;
  general_advice?: string;
  cropGuidance?: CropGuidance | null;
  daysSinceSowing?: number;
  daysToHarvestEstimate?: number;
  harvestWindow?: string;
  disclaimer?: string;
  createdAt?: string;
  confidence?: number;
  generatedBy?: string;
}

/**
 * `GET /reports/farm/{id}` — the backend's own daily rollup: farm metadata,
 * the last five leaf scans, latest NDVI, current weather, active alerts and
 * the latest recommendation, plus pre-written observation sentences.
 */
export interface FarmReport {
  reportId?: string;
  farmId?: string;
  farmName?: string;
  location?: string;
  area?: number;
  cropType?: string;
  generatedAt?: string;
  farmDetails?: Farm;
  cropDetails?: Crop[];
  recentDiseaseAnalyses?: Diagnosis[];
  /** The newest document from the farm's satellite history, stored camelCase. */
  latestNDVI?: (NdviAnalysis & Record<string, unknown>) | null;
  currentWeather?: WeatherCurrent & Record<string, unknown>;
  activeWeatherAlerts?: WeatherAlert[];
  latestRecommendation?: Recommendation | null;
  summaryObservations?: string[];
}

export interface FarmAlert {
  alertId?: string;
  id?: string;
  farmId?: string;
  title?: string;
  message?: string;
  severity?: string;
  type?: string;
  isRead?: boolean;
  createdAt?: string;
}

export interface AppNotification {
  notificationId?: string;
  id?: string;
  title?: string;
  message?: string;
  type?: string;
  severity?: string;
  read?: boolean;
  isRead?: boolean;
  createdAt?: string;
  timestamp?: string;
}

/** `GET /health` — the backend reports each subsystem separately. */
export interface HealthStatus {
  status?: string;
  appName?: string;
  environment?: string;
  timestamp?: string;
  services?: {
    database?: string;
    weather?: string;
    /** `loaded` or `vision_fallback_active` depending on model state. */
    ai_model?: string;
    satellite?: string;
  };
}

/** `GET /gee/status` — whether Earth Engine is configured or the fallback is live. */
export interface GeeStatus {
  available?: boolean;
  fallback_active?: boolean;
  project_id?: string | null;
  api_key_configured?: boolean;
}

/** `GET /gee/ndvi/season/{farmId}` — last-year vs this-year NDVI comparison. */
export interface SeasonComparison {
  farmId: string;
  dataSource?: string;
  thisYear: SeasonWindow;
  lastYear: SeasonWindow;
  deltaMean?: number;
  trend?: "improving" | "declining" | "stable";
  monthly: SeasonMonth[];
  generatedAt?: string;
}

export interface SeasonWindow {
  start: string;
  end: string;
  meanNdvi: number;
  points: NdviTimeseriesPoint[];
}

export interface SeasonMonth {
  month: string; // "01".."12"
  thisYear?: number | null;
  lastYear?: number | null;
  delta?: number | null;
}

/** `POST /yield/predict/{farmId}` — prediction + evidence + model card. */
export interface YieldBundle {
  prediction: YieldPrediction;
  evidence?: Record<string, unknown>;
  model?: Record<string, unknown>;
}

export interface YieldPrediction {
  crop?: string;
  knownCrop?: boolean;
  predictedYieldTHa?: number;
  confidenceLowTHa?: number;
  confidenceHighTHa?: number;
  quintalsPerHectare?: number;
  percentOfPotential?: number;
  potentialTHa?: number;
  predictedTotalTonnes?: number;
  areaHectares?: number;
  dominantFactors?: string[];
}

/** `GET /recommendations/crop/{cropType}` — per-crop agronomic profile. */
export interface CropGuidance {
  crop: string;
  known?: boolean;
  season?: string;
  durationDays?: number;
  currentStage?: string;
  stageAdvice?: string;
  waterRequirementMm?: number;
  irrigationIntervalDays?: number;
  criticalStages?: string[];
  nutritionPlan?: { basal?: string; topdress_n?: string };
  stageFertilizer?: Record<string, string>;
  pestWatch?: string[];
  diseaseWatch?: string[];
  harvestSigns?: string;
  yieldPotentialTHa?: number;
  preferredSoilPh?: number[];
  disclaimer?: string;
}

/** `GET /weather/advice` — rules over live weather + soil readings. */
export interface WeatherAdvice {
  status?: "good" | "caution" | "attention";
  summary?: Record<string, number | string | null>;
  advisories: {
    kind?: string;
    severity: "danger" | "warning" | "info" | "success";
    title: string;
    detail?: string;
    action?: string;
  }[];
}
