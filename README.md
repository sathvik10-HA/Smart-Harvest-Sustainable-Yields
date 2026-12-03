# Smart Harvest: Spectral Crop Guardianship for Sustainable Yields

**A software-only precision-agriculture platform combining a FastAPI intelligence backend with a multilingual Next.js farmer dashboard.**

Smart Harvest brings together Sentinel-2 satellite NDVI analytics, AI leaf-disease vision diagnostics, weather-derived soil telemetry, machine-learning irrigation & anomaly models, ridge-regression crop yield prediction, a 15-crop agronomic knowledge base, year-over-year season comparisons, and a voice-enabled multilingual LLM farm advisor across **23 languages** (English + all 22 languages in India's Eighth Schedule).

> [!IMPORTANT]
> **Software-Only Architecture — Zero Physical IoT Hardware Required**
>
> Smart Harvest requires **no Arduino, ESP8266, Raspberry Pi, or MQTT field hardware** to run. Soil and microclimate telemetry are modeled dynamically from real-time weather feeds and agronomic baselines, and every cloud dependency (Google Earth Engine, OpenWeatherMap, Firebase, OpenRouter/Gemini) includes deterministic or local fallbacks so the entire platform runs end-to-end out of the box with zero API keys.

---

## Table of Contents

- [Key Capabilities](#key-capabilities)
- [System Architecture & Fallbacks](#system-architecture--fallbacks)
- [Web Dashboard Pages (`web-app/`)](#web-dashboard-pages-web-app)
- [Repository Layout](#repository-layout)
- [Quick Start](#quick-start)
  - [Prerequisites](#prerequisites)
  - [Option 1: One-Command Dev Launcher (Windows)](#option-1-one-command-dev-launcher-windows)
  - [Option 2: Manual Setup (Windows, macOS, Linux)](#option-2-manual-setup-windows-macos-linux)
  - [Option 3: Docker Compose (Backend)](#option-3-docker-compose-backend)
- [Configuration & Environment Variables](#configuration--environment-variables)
  - [Backend Environment (`backend/.env`)](#backend-environment-backendenv)
  - [Authentication Modes](#authentication-modes)
  - [Frontend Settings (`localStorage`)](#frontend-settings-localstorage)
- [API Reference (`/api/v1`)](#api-reference-apiv1)
- [Supported Crops, Disease Classes & Localization](#supported-crops-disease-classes--localization)
  - [15-Crop Agronomic Knowledge Base](#15-crop-agronomic-knowledge-base)
  - [48-Class AI Disease Vision Taxonomy](#48-class-ai-disease-vision-taxonomy)
  - [23-Language Interface & Voice I/O](#23-language-interface--voice-io)
- [ML Training & Testing](#ml-training--testing)
  - [Retraining Sensor ML Models](#retraining-sensor-ml-models)
  - [Running Backend & Frontend Checks](#running-backend--frontend-checks)
- [Firebase, Data Connect & Production Notes](#firebase-data-connect--production-notes)

---

## Key Capabilities

- **Interactive Polygon Field Mapping & Geodesic Measurement**
  - Trace field parcels vertex-by-vertex on a multi-basemap Leaflet canvas (`Esri World Imagery`, `Satellite + Labels`, `OpenStreetMap`, `CARTO Light`).
  - `POST /api/v1/farms/boundary` computes exact ellipsoidal area (hectares and acres) and perimeter (meters) on WGS84 via **Shapely** and **PyProj**, persisting records to both `backend/data/farm_boundaries.json` and the farm repository so satellite, weather, and yield layers share one geometry.
- **Multi-Source Sentinel-2 Satellite NDVI Telemetry**
  - Computes normalized difference vegetation index (`(NIR - Red) / (NIR + Red)`, Sentinel-2 bands `B08` and `B04` at 10 m resolution) with zonal health classification (`Healthy >= 0.65`, `Moderate >= 0.45`, `Stressed >= 0.25`, `Severe Stress / Bare Soil < 0.25`) and canopy percentage splits (Dense `> 0.6`, Moderate `0.3–0.6`, Stress `< 0.3`).
  - Supports **Google Earth Engine** (`COPERNICUS/S2_SR_HARMONIZED` with Scene Classification Layer cloud masking for SCL classes `0, 1, 2, 3, 8, 9, 10, 11`), **Agromonitoring API**, a **deterministic seasonal model fallback**, and an offline **Sentinel-2 Level-2A `.SAFE` raster processor** (`/api/v1/sentinel/*`) that outputs LZW-compressed GeoTIFFs and transparent PNG previews.
- **AI Crop Disease Vision & Dual-Track Treatment Engine**
  - Combines a HuggingFace **MobileNetV2** model (`linkanjarad/mobilenet_v2_1.0_224-plant-disease-identification`, 38 PlantVillage classes), an **OpenCV** HSV/Canny lesion & foliage segmentation analyzer, a **cereal/cash-crop specialized classifier** (triggered by crop hints for Rice, Sugarcane, Cotton, and Wheat), and a **spectral color-ratio fallback** when deep learning weights are unavailable.
  - Returns top-3 predictions, confidence scores, pathogen scientific names, observed symptoms, **organic & chemical treatment protocols**, and preventive actions.
- **Modeled Soil Telemetry & Scikit-Learn Sensor ML Pipeline**
  - Derives soil moisture (%), soil temperature at 10 cm (°C), soil pH, ambient humidity/temperature, and NPK (ppm) from live weather conditions using agronomic models (`backend/app/services/iot_service.py`).
  - Runs three pre-trained `scikit-learn` models (`backend/models/*.joblib`, trained on `backend/data/irrigation.csv`, 3,000 samples):
    1. **Random Forest Pump Classifier** — predicts irrigation pump `ON`/`OFF` with confidence probability.
    2. **KMeans Field-Condition Clustering** — classifies conditions into 6 agronomic profiles (`Hot & Dry`, `Cool & Dry`, `Cool & Humid`, `Hot & Wet`, `Hot & Arid Soil`, `Cool & Saturated`).
    3. **Isolation Forest Anomaly Detector** — flags unusual or potentially faulty telemetry readings.
- **Yield Prediction & Year-over-Year Season Comparison**
  - **Closed-form NumPy Ridge Regression** (`backend/app/ml/yield_predictor.py`) operating in log-space over 6 field features (`mean_ndvi`, `peak_ndvi`, `rainfall_mm`, `mean_temp_c`, `soil_ph`, `nitrogen_kg_ha`) plus crop one-hot offsets and non-linear stress terms (water deficit/excess, quadratic temperature deviation, pH excursion, nitrogen saturation/toxicity).
  - Pre-trained at import on 4,000 synthetic agronomic samples and **automatically refits (`refit()`)** once ≥ 3 real harvest records are submitted via `PUT /api/v1/yield/record/{farm_id}`, blending recorded evidence with priors.
  - Compares current vs prior-year NDVI windows (`GET /api/v1/gee/ndvi/season/{farm_id}`) with monthly deltas, trend labels, interactive time-lapse slider, and an Indian Rupee (₹) gross revenue estimator.
- **Live Weather, Geocoding & Field-Work Advisory Rules**
  - Keyless **Open-Meteo** integration for place search/geocoding, current weather, and 7-day daily forecasts (with 5-minute TTL caching and in-flight request coalescing), plus optional **OpenWeatherMap** current/5-day endpoints.
  - Threshold-based agronomy rules (`backend/app/weather/agro_advice.py`) evaluate irrigation timing, drainage prep, spraying drift/wash-off windows, heat/cold stress, soil pH/NPK deficits, and crop-specific water demand.
- **Decision-Support Engine & Multilingual Voice Advisor**
  - Combines live weather, growth stage (automatically calculated from `sowingDate` when available), latest NDVI, recent disease scans, and the **15-crop ICAR/KVK-style knowledge base**.
  - Interactive chatbot (`POST /api/v1/chatbot/ask`) grounded in live farm context, supporting **OpenRouter**, **Google Gemini**, or an offline rule-based advisor, paired with browser **Web Speech API** speech-to-text (mic) and text-to-speech (speaker / auto-read aloud).

---

## System Architecture & Fallbacks

```mermaid
flowchart LR
    UI["Next.js 16 Dashboard (web-app, :5500)\nLeaflet · Web Speech · 23 Locales"]
    API["FastAPI Backend (backend, :8000 /api/v1)"]

    UI -->|"REST + Bearer Token (optional in dev)"| API

    subgraph Engines["Backend Intelligence & Storage Layers"]
        AUTH["Auth & Security\nFirebase Admin / Google x509 Certs / Dev Fallback"]
        GEO["Boundary & Geo\nShapely + PyProj WGS84 · JSON + Firestore"]
        SAT["Satellite NDVI\nGEE -> Agromonitoring -> Seasonal Model\n+ Local Sentinel-2 L2A .SAFE"]
        DIS["Disease Vision\nMobileNetV2 + OpenCV + Cereal Rules\n+ Spectral Fallback"]
        IOT["Soil Telemetry & Sensor ML\nWeather-Derived IoT + RF / KMeans / IsoForest"]
        YLD["Yield & Season Analytics\nLog-Space Ridge Regression + YoY NDVI"]
        WX["Weather & Agro-Advice\nOpen-Meteo (keyless) / OpenWeatherMap"]
        BOT["Farm Advisor\nOpenRouter -> Gemini -> Rule-Based"]
        DB["Data Store\nCloud Firestore / Storage -> In-Memory & Local Disk"]
    end

    API --> AUTH
    API --> GEO
    API --> SAT
    API --> DIS
    API --> IOT
    API --> YLD
    API --> WX
    API --> BOT
    API --> DB
```

### Credentialed Cloud Mode vs. Zero-Credential Local Mode

| Subsystem | With Credentials Configured (`backend/.env`) | Zero-Credential Local Fallback |
| :--- | :--- | :--- |
| **Weather & Geocoding** | Open-Meteo (keyless) + OpenWeatherMap (`OPENWEATHER_API_KEY`) | Open-Meteo works keyless live; OpenWeatherMap degrades to realistic structured defaults |
| **Satellite NDVI** | Google Earth Engine Sentinel-2 SR (`GEE_PROJECT_ID` / `GEE_SERVICE_ACCOUNT` / `GEE_API_KEY`) → Agromonitoring (`AGROMONITORING_API_KEY`) | Deterministic seasonal NDVI generator & band-math simulation (`ndvi_history_service.py` / `satellite_processor.py`) |
| **Database & File Uploads** | Google Cloud Firestore & Firebase Cloud Storage (`firebase_service_account.json` or env vars) | Thread-safe `_in_memory_db`, `backend/data/farm_boundaries.json`, and local `/static/uploads` |
| **Authentication** | Firebase ID token verification via Admin SDK or Google public x509 certificates (`PyJWT`) | `ALLOW_DEV_AUTH=true` accepts unauthenticated requests or mock tokens (`mock_token`, `dev_token`, `test_token`) as `dev_farmer_123` |
| **AI Leaf Diagnosis** | HuggingFace MobileNetV2 (downloaded lazily via `transformers` + `torch`) + OpenCV | OpenCV HSV/Canny spectral feature classifier (`_spectral_vision_fallback` / cereal rules) |
| **Farm Chatbot** | OpenRouter (`OPENROUTER_API_KEY` + `CHAT_MODEL`) → Google Gemini (`GEMINI_API_KEY`) | Deterministic rule-based advisor (`_rule_based_response`) |

---

## Web Dashboard Pages (`web-app/`)

All 11 screens live under `web-app/src/app/` inside a unified responsive shell (`Shell.tsx`, `Sidebar.tsx`, `Topbar.tsx`) with light/dark theme support and `Chakra Petch`, `Inter`, and `JetBrains Mono` typography:

| Route | Screen | Key Features & Backend Integration |
| :--- | :--- | :--- |
| `/` | **Field Diagnostics** | Pull-only Sentinel-2 NDVI scan, `AUTO` / `GEE` / `AGRO` source toggle, Leaflet overlay across 4 basemaps, stress zone meters, acquisition stat cards, and canvas NDVI time-series chart with min/max band |
| `/dashboard` | **Field Overview** | Account summary (registered plots, total hectares, live temp, modeled soil moisture), clickable field registry switcher, notices feed, unresolved field alerts, and quick action links |
| `/field-map` | **Farm Mapping & Plots** | Vertex-by-vertex Leaflet polygon tracing, undo vertex, parcel name & crop editing, server-side WGS84 geodesic area (ha/acres) and perimeter (m) computation (`POST /api/v1/farms/boundary`) |
| `/disease` | **Leaf Disease Scanner** | Drag-and-drop image upload, crop hint selector (routes cereal/cash crops to specialized classifier), confidence meter, symptoms, organic & chemical treatment cards, preventive actions, top-3 classes, and scan history |
| `/sensors` | **Soil & IoT Sensors** | Modeled 10 cm soil moisture, soil temp, pH, air humidity, air temp, NPK readings, 24H/48H/72H sparklines, root-zone balance meters, soil advisories, and reading ledger |
| `/weather` | **Microclimate Forecast** | Open-Meteo location search (re-centers coordinates app-wide), current conditions, 7-day daily outlook cards, rainfall distribution sparkline, field-work risk summaries, and weather alerts |
| `/recommendations` | **AI Advisory Engine & Advisor** | Stage-aware Irrigation, Fertilizer, Disease, Weather, Field Hygiene & Harvest Window tracks alongside the multilingual chat assistant with Web Speech mic input (`STT`) and speaker/auto-read output (`TTS`) |
| `/season` | **Season & Yield Analytics** | Last-year vs this-year monthly NDVI chart (`4`/`6`/`12` months), interactive NDVI time-lapse slider, ridge-regression yield prediction (t/ha, 95% CI, quintals/ha, field total), actual harvest recording form, ₹ revenue estimator, 15-crop guidance card, and weather/field-work advice |
| `/alerts` | **Alerts & Notices** | Dual-store feed merging account notifications (`/notifications`) and field alerts (`/farms/{id}/alerts`), filterable by `ALL`/`UNREAD` and `BOTH`/`ACCOUNT`/`FIELD`, with optimistic PATCH acknowledgement |
| `/digest` | **Daily Digest** | Server-compiled farm intelligence report (`/reports/farm/{farm_id}`) with summary observations, latest NDVI, top 5 leaf scans, crop entries, weather snapshot, Web Share API / link copy, and `Save PDF` (`window.print()`) |
| `/settings` | **Operations Settings** | Backend URL & optional Firebase ID token editor, `Test link` probe (`/health` + `/gee/status`), coordinate editor with browser geolocation & Mandya demo preset, NDVI pipeline selector, light/dark toggle, 23-language picker with coverage %, and `localStorage` reset |

---

## Repository Layout

```text
Smart-Harvest-Sustainable-Yields-main/
├── web-app/                         # ACTIVE FRONTEND (Next.js 16, React 19, TypeScript, Tailwind v4)
│   ├── src/
│   │   ├── app/                     # App Router pages (11 screens) & global CSS
│   │   ├── components/              # AppProvider, Shell, Sidebar, Topbar, MapCanvas, Charts, UI primitives
│   │   ├── lib/                     # Typed API client, normalizers, types, Web Speech voice helpers, i18n
│   │   │   └── i18n/locales/        # 23 dot-namespaced locale JSON files (en + 22 Indian languages)
│   │   └── dataconnect-generated/   # Generated Firebase Data Connect JS/React SDKs
│   ├── scripts/
│   │   └── port-translations.mjs    # Syncs legacy frontend/translations.js into i18n JSON files
│   ├── next.config.ts               # Turbopack root config, cacheComponents, partialPrefetching
│   └── package.json                 # Runs dev and start on :5500 (override via -p)
│
├── backend/                         # ACTIVE BACKEND (FastAPI, Uvicorn, Pydantic v2)
│   ├── app/
│   │   ├── main.py                  # FastAPI app, CORS configuration, router registration, static mounts
│   │   ├── api/routes/              # Active /api/v1 routers (16 route modules)
│   │   ├── core/                    # Settings (pydantic-settings), Firebase init, security, logging, exceptions
│   │   ├── database/                # FirestoreManager (with _in_memory_db fallback), storage, 12 repositories
│   │   ├── ml/                      # MobileNetV2 disease detector, yield ridge regression, TF fallback wrapper
│   │   ├── recommendations/         # 15-crop knowledge base, stage engine, irrigation/fertilizer/disease rules
│   │   ├── satellite/               # GEE client, Agromonitoring client, WGS84 geometry, Sentinel-2 .SAFE processor
│   │   ├── schemas/                 # Pydantic request/response schemas
│   │   ├── services/                # Business logic, boundary store, IoT simulator, Sensor ML, NDVI history
│   │   ├── utils/                   # Geodesic area/perimeter helpers, image validation, response envelopes
│   │   └── weather/                 # Open-Meteo client, OpenWeatherMap client, alerts & agro_advice rules
│   ├── data/
│   │   ├── irrigation.csv           # 3,000-row sensor dataset (Soil Moisture, Temperature, Air Humidity, Pump Data)
│   │   └── farm_boundaries.json     # Local persistent GeoJSON parcel boundary store
│   ├── models/                      # Pre-trained joblib artifacts (pump_classifier, cluster_model, anomaly_model, sensor_scaler)
│   ├── results/                     # Evaluation CSVs & matplotlib plots generated by training scripts
│   ├── scripts/                     # Standalone model test script (test_disease_model.py)
│   ├── tests/                       # Pytest suite (9 test files)
│   ├── train_pump_classifier.py     # Trains Random Forest pump classifier from irrigation.csv
│   ├── train_sensors.py             # Trains KMeans clustering & Isolation Forest anomaly detector
│   ├── requirements.txt             # Python dependencies
│   ├── .env.example                 # Environment configuration template
│   ├── Dockerfile                   # Python 3.11-slim container build
│   └── docker-compose.yml           # Local container orchestration (:8000)
│
├── dataconnect/                     # Firebase Data Connect Cloud SQL PostgreSQL schema & GraphQL connectors
├── frontend/                        # Legacy static HTML/JS/CSS frontend (migration reference & i18n source)
├── smart-harvest-ui/                # Standalone React + Vite showcase prototype (mockData-driven)
├── index.html, app.js, ...          # Root-level static hosting bundle targeted by firebase.json ("public": ".")
├── firebase.json, .firebaserc       # Firebase Hosting, Firestore rules, Storage rules, Data Connect config
├── firestore.rules, storage.rules   # Authenticated read/write rules for Firestore & Cloud Storage
├── start-dev.ps1                    # Windows PowerShell one-command launcher (:8000 + :5500)
└── README.md                        # Project documentation
```

> [!NOTE]
> `backend/app/api/` also contains legacy unmounted router stubs (`auth.py`, `disease.py`, `farms.py`, `recommendations.py`, `reports.py`, `satellite.py`, `weather.py`) from an earlier iteration; all active API endpoints are mounted from `backend/app/api/routes/` inside `backend/app/main.py`. Similarly, `frontend/` and the root static files (`index.html`, `app.js`) represent the legacy static frontend superseded by `web-app/`.

---

## Quick Start

### Prerequisites

- **Python**: `3.11` or newer (backend Docker image uses `python:3.11-slim`)
- **Node.js**: `20.9` or newer, with `npm`
- **Optional**: Docker & Docker Compose (for containerized backend execution)

### Option 1: One-Command Dev Launcher (Windows)

From the repository root (`Smart-Harvest-Sustainable-Yields-main/`):

1. **First-time dependency installation**:

```powershell
python -m venv venv
.\venv\Scripts\python.exe -m pip install -r backend\requirements.txt
npm --prefix web-app install
```

> [!TIP]
> The pre-trained sensor ML pipeline (`backend/app/services/sensor_ml_service.py`) and JWT certificate verification (`backend/app/core/security.py`) also rely on `scikit-learn`, `joblib`, `PyJWT`, and `cryptography` (already present in standard installs or installable via `pip install scikit-learn joblib PyJWT cryptography` if using a fresh minimal venv).

2. **Start both servers**:

```powershell
.\start-dev.ps1          # Starts FastAPI on :8000 and Next.js web-app on :5500
.\start-dev.ps1 -Stop    # Stops only the background processes tracked in .dev-pids.txt
```

3. Open **<http://localhost:5500>** in your browser. Interactive Swagger API docs are at **<http://127.0.0.1:8000/docs>** (and ReDoc at **<http://127.0.0.1:8000/redoc>**).

### Option 2: Manual Setup (Windows, macOS, Linux)

> [!IMPORTANT]
> Always launch `uvicorn` from inside the `backend/` directory so `.env`, `firebase_service_account.json`, `data/`, `models/`, and relative paths resolve properly.

**Windows (PowerShell):**

```powershell
# Terminal 1 — Backend (port 8000)
cd backend
..\venv\Scripts\Activate.ps1
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload

# Terminal 2 — Web App (port 5500)
cd web-app
npm run dev
```

**macOS / Linux (Bash):**

```bash
# First-time setup from repo root
python3 -m venv venv
./venv/bin/pip install -r backend/requirements.txt
npm --prefix web-app install

# Terminal 1 — Backend (port 8000)
cd backend
../venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload

# Terminal 2 — Web App (port 5500)
cd web-app
npm run dev
```

### Option 3: Docker Compose (Backend)

```bash
cd backend
docker-compose up --build -d
curl http://localhost:8000/api/v1/health
```

The container exposes port `8000`, mounts `./app:/app/app` for live inspection, and loads defaults from `.env.example` (override via `env_file` in `backend/docker-compose.yml` if using a custom `.env`). Run the Next.js frontend separately via `npm --prefix web-app run dev`.

---

## Configuration & Environment Variables

### Backend Environment (`backend/.env`)

Copy `backend/.env.example` to `backend/.env` to customize settings (`backend/app/core/config.py`):

| Variable | Default | Description |
| :--- | :--- | :--- |
| `APP_NAME` | `"Smart Harvest: Spectral Crop Guardianship"` | Application display name in FastAPI & `/health` |
| `ENVIRONMENT` | `development` | Runtime environment (`development` / `production`) |
| `DEBUG` | `True` | Enables Uvicorn reload and debug details in error payloads |
| `PORT` | `8000` | Server listen port |
| `API_V1_STR` | `/api/v1` | Base API router prefix |
| `ALLOW_DEV_AUTH` | `True` | Allows missing auth header or dev tokens (`mock_token`, `dev_token`, `test_token`, `DEMO_FIREBASE_TOKEN`) to resolve as `dev_farmer_123`. **Set to `false` in production.** |
| `ALLOWED_ORIGINS` | Local dev ports (`3000`, `5000`, `5500`, `8000`) | Comma-separated or JSON list of CORS origins (`main.py` also appends `8080`, `4200`, `3001`, `4000`, `5173`, `8001`, `5500`, `5600`) |
| `FIREBASE_PROJECT_ID` | `smart-harvest-4cba4` | Firebase project ID for JWT `aud`/`iss` validation |
| `FIREBASE_CREDENTIALS_PATH` | `firebase_service_account.json` | Path to service account JSON (resolved relative to `backend/` or `backend/app/database/`) |
| `FIREBASE_PRIVATE_KEY` | `""` | Alternative env-var service account private key (`\n` supported) |
| `FIREBASE_CLIENT_EMAIL` | `""` | Alternative env-var service account client email |
| `FIREBASE_STORAGE_BUCKET` | `smart-harvest-4cba4.firebasestorage.app` | Firebase Cloud Storage bucket name |
| `OPENWEATHER_API_KEY` | `""` | Optional OpenWeatherMap API key (Open-Meteo requires no key) |
| `AGROMONITORING_API_KEY` | `""` | Optional Agromonitoring API key (secondary satellite NDVI source) |
| `GOOGLE_MAPS_API_KEY` | `""` | Optional Google Maps API key |
| `GEE_PROJECT_ID` | `""` | Google Earth Engine cloud project ID |
| `GEE_SERVICE_ACCOUNT` | `""` | GEE service account email (or leave blank for ADC) |
| `GEE_API_KEY` | `""` | GEE high-volume endpoint key |
| `OPENROUTER_API_KEY` | `""` | Primary LLM provider key for `/chatbot/ask` |
| `CHAT_MODEL` | `google/gemini-2.5-flash` | Model ID sent to OpenRouter |
| `ANTHROPIC_API_KEY` | `""` | Fallback key checked by the OpenRouter client if `OPENROUTER_API_KEY` is empty |
| `GEMINI_API_KEY` | `""` | Secondary direct LLM provider (`generativelanguage.googleapis.com`) |
| `GEMINI_MODEL_NAME` | `gemini-2.0-flash` | Gemini model name when using `GEMINI_API_KEY` |
| `SENTINEL_SAFE_DIR` | `data/sentinel` | Directory containing local Sentinel-2 Level-2A `.SAFE` products |
| `SENTINEL_OUTPUT_DIR` | `app/static/sentinel_output` | Output directory for processed NDVI GeoTIFF & PNG previews |
| `MODEL_PATH` | `app/ml/models/crop_disease_model` | Optional TensorFlow SavedModel/HDF5 path checked at `/health` |
| `CONFIDENCE_THRESHOLD` | `0.60` | Confidence threshold for disease classification |
| `IMAGE_SIZE` | `224` | Input dimension for image preprocessing |

### Authentication Modes

`backend/app/core/security.py` verifies `Authorization: Bearer <token>` in the following order:

1. **Dev Mode (`ALLOW_DEV_AUTH=true`)**: Requests with no `Authorization` header, empty bearer tokens, or mock tokens (`mock_token`, `dev_token`, `test_token`, `DEMO_FIREBASE_TOKEN`) resolve to `dev_farmer_123`.
2. **Firebase Admin SDK**: Used if a valid `firebase_service_account.json` (matching `FIREBASE_PROJECT_ID`) or `FIREBASE_PRIVATE_KEY` + `FIREBASE_CLIENT_EMAIL` is loaded. (Mismatched project keys are automatically rejected so valid frontend ID tokens are not broken.)
3. **Standalone Google Public x509 Certificates**: Verifies RS256 Firebase JWTs against Google's `securetoken@system.gserviceaccount.com` certificates using `PyJWT` + `cryptography` (cached in memory for 1 hour) — works without any server-side private key.

### Frontend Settings (`localStorage`)

The Next.js dashboard runs completely client-side against the FastAPI API and persists user preferences in browser `localStorage` using `smartHarvest*` keys (compatible with the legacy frontend):

- `smartHarvestApiBaseUrl` (default: `http://127.0.0.1:8000`)
- `smartHarvestAuthToken` (automatically cleared on `401` or expired `exp` claim)
- `smartHarvestWeatherLat`, `smartHarvestWeatherLon`, `smartHarvestLocationName` (default: `12.5218`, `76.8951`, `Mandya, Karnataka`)
- `smartHarvestSelectedFarmId`, `smartHarvestNdviSource` (`auto` | `gee` | `agro`)
- `smartHarvestTheme` (`light` | `dark`), `smartHarvestLang` (default: `en`)

---

## API Reference (`/api/v1`)

Most endpoints return a standardized JSON envelope `{ "success": true, "message": "...", "data": ... }` (with `/iot/*`, `/sentinel/*`, `/gee/*`, `/chatbot/ask`, and `/farms/*boundary` returning dedicated structured payloads handled transparently by `web-app/src/lib/api.ts`).

### System, Auth & Users

| Method | Endpoint | Description | Auth |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Root online status & link to `/docs` | Open |
| `GET` | `/api/v1/health` | Service health check (DB, weather, AI model status, satellite) | Open |
| `GET` | `/api/v1/auth/verify` | Verify Firebase ID token and get/create user record | Required |
| `GET` | `/api/v1/users/me` | Retrieve authenticated user profile | Required |
| `PUT` | `/api/v1/users/me` | Update user profile (`name`, `phone`, `preferredLanguage`) | Required |
| `PATCH` | `/api/v1/users/me/language` | Update preferred language code | Required |

### Farms, Boundaries, Sensors & Alerts

| Method | Endpoint | Description | Auth |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/farms` | Create a new farm record | Required |
| `GET` | `/api/v1/farms` | List farms for user (returns demo Mandya farms if empty) | Required |
| `GET` | `/api/v1/farms/{farm_id}` | Get farm details by ID | Required |
| `PUT` | `/api/v1/farms/{farm_id}` | Update farm details | Required |
| `DELETE` | `/api/v1/farms/{farm_id}` | Delete farm and cascade-delete crops, sensors, alerts, recommendations, analyses | Required |
| `POST` | `/api/v1/farms/boundary` | Save GeoJSON Polygon & compute WGS84 area (ha/acres) and perimeter (m); also mounted at `/farms/boundary` | Required |
| `GET` | `/api/v1/farms/{farm_id}/boundary` | Retrieve stored parcel GeoJSON (falls back to Mandya reference parcel); also mounted at `/farms/{farm_id}/boundary` | Open |
| `GET` | `/api/v1/farms/{farm_id}/overview` | Hydrated farm overview (crops, latest 5 sensor readings, alerts, satellite history) | Required |
| `GET` | `/api/v1/farms/{farm_id}/sensors` | Get persisted sensor readings for a farm | Required |
| `POST` | `/api/v1/farms/{farm_id}/sensors` | Record a sensor reading for a farm | Required |
| `GET` | `/api/v1/farms/{farm_id}/alerts` | List alerts scoped to a farm | Required |
| `POST` | `/api/v1/farms/{farm_id}/alerts` | Create a farm alert | Required |
| `PATCH` | `/api/v1/farms/{farm_id}/alerts/{alert_id}/read` | Mark a farm alert as read | Required |

### Crops & AI Leaf Disease Detection

| Method | Endpoint | Description | Auth |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/farms/{farm_id}/crops` | Register a crop entry on a farm | Required |
| `GET` | `/api/v1/farms/{farm_id}/crops` | List crops registered on a farm | Required |
| `GET` | `/api/v1/crops/{crop_id}` | Get crop details by ID | Required |
| `PUT` | `/api/v1/crops/{crop_id}` | Update crop details | Required |
| `DELETE` | `/api/v1/crops/{crop_id}` | Delete crop entry | Required |
| `POST` | `/api/v1/disease/analyze` | Multipart upload (`image`, optional `cropType`, `farmId`, `cropId`) → AI classification + treatment plan | Optional |
| `GET` | `/api/v1/disease/history` | Retrieve leaf scan history (optional `?farmId=`) | Required |

### Satellite NDVI, Google Earth Engine & Local Sentinel-2 Processing

| Method | Endpoint | Description | Auth |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/satellite/ndvi` | Run farm NDVI analysis (GEE → Agromonitoring → Simulated) | Required |
| `GET` | `/api/v1/satellite/history/{farm_id}` | Retrieve farm NDVI analysis history (generates chronological demo frames if empty) | Required |
| `GET` | `/api/v1/gee/status` | Check Google Earth Engine initialization & project config | Open |
| `POST` | `/api/v1/gee/ndvi` | Compute Sentinel-2 SR median composite NDVI via GEE (with seasonal model fallback) | Required |
| `GET` | `/api/v1/gee/ndvi/timeseries/{farm_id}` | Retrieve multi-date NDVI time-series (`startDate`, `endDate`, `maxCloudPct`) | Required |
| `GET` | `/api/v1/gee/ndvi/season/{farm_id}` | Compare this-year vs last-year NDVI (`windowDays`, 30–365) | Required |
| `POST` | `/api/v1/sentinel/process` | Process local Sentinel-2 L2A `.SAFE` directory (`B04`, `B08`, `SCL` 20m→10m) into GeoTIFF + PNG | Open |
| `GET` | `/api/v1/sentinel/ndvi/{field_id}` | Retrieve cached/disk GeoTIFF & PNG URLs, bounds, and stats | Open |
| `GET` | `/api/v1/sentinel/statistics/{field_id}` | Retrieve cached NDVI statistics & cloud masking percentage | Open |

### Weather, Agro-Advice, IoT Telemetry & Sensor ML

| Method | Endpoint | Description | Auth |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/weather/current` | Real-time weather + severe weather alerts (OpenWeatherMap + fallback) | Required |
| `GET` | `/api/v1/weather/forecast` | 5-day weather forecast + alerts (OpenWeatherMap + fallback) | Required |
| `GET` | `/api/v1/weather/open-meteo/search` | Geocode a place name via free Open-Meteo API | Open |
| `GET` | `/api/v1/weather/open-meteo/forecast` | Current conditions + 7-day forecast + farm alerts by `lat`/`lon` | Open |
| `GET` | `/api/v1/weather/open-meteo/location` | Combined geocoding + 7-day Open-Meteo forecast by location `name` | Open |
| `GET` | `/api/v1/weather/advice` | Threshold field-work advice rules over Open-Meteo + IoT soil + optional `crop` | Open |
| `GET` | `/api/v1/iot/latest` | Latest weather-derived soil & environmental readings + advisories | Open |
| `GET` | `/api/v1/iot/history` | Simulated hourly diurnal sensor history (`hours`: `1–168`) | Open |
| `GET` | `/api/v1/iot/ml/status` | Load status & cluster definitions for trained sensor ML models | Open |
| `POST` | `/api/v1/iot/ml/predict` | Run Random Forest pump, KMeans cluster, and Isolation Forest anomaly models | Open |
| `GET` | `/api/v1/iot/ml/live-decision` | Fetch live/simulated telemetry and evaluate through all 3 ML models | Open |

### Recommendations, Yield Prediction, Chatbot, Reports & Notifications

| Method | Endpoint | Description | Auth |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/recommendations/farm/{farm_id}` | Generate stage-aware irrigation, fertilizer, disease, weather & crop guidance | Required |
| `GET` | `/api/v1/recommendations/crops` | List all 15 crops in the agronomic knowledge base | Open |
| `GET` | `/api/v1/recommendations/crop/{crop_type}` | Get full stage, water, NPK, pest, disease, pH, and harvest profile for a crop | Open |
| `GET` | `/api/v1/yield/model` | Yield model card (ridge regression features, sample count, training $R^2$, mode) | Open |
| `POST` | `/api/v1/yield/predict/{farm_id}` | Predict season yield (t/ha, total tonnes, 95% CI, dominant stress factors) | Required |
| `PUT` | `/api/v1/yield/record/{farm_id}` | Record actual harvested yield (`actualTHa`, `season`); refits model once ≥ 3 actuals exist | Required |
| `GET` | `/api/v1/yield/history/{farm_id}` | Retrieve predicted & actual harvest records for a farm | Required |
| `POST` | `/api/v1/chatbot/ask` | Ask farm advisor (`message`, `farmId`, `history`, `language`); returns grounded reply | Required |
| `GET` | `/api/v1/reports/farm/{farm_id}` | Compile comprehensive farm intelligence report (`Daily Digest`) | Required |
| `GET` | `/api/v1/notifications` | Retrieve account-wide notifications | Required |
| `PATCH` | `/api/v1/notifications/{id}/read` | Mark notification as read | Required |

---

## Supported Crops, Disease Classes & Localization

### 15-Crop Agronomic Knowledge Base

Defined in `backend/app/recommendations/crop_knowledge.py` with alias resolution (e.g., `"paddy"`, `"gehu"`, `"ganna"`, `"kapas"`, `"tamatar"`, `"pyaz"`, `"haldi"`, `"sarson"`):

| Crop | Typical Season | Cycle (Days) | Water Demand | Yield Potential | Preferred Soil pH |
| :--- | :--- | :---: | :---: | :---: | :---: |
| **Rice (Paddy)** | Kharif / irrigated Rabi | 120 | 1,200 mm | 5.5 t/ha | 5.5–7.0 |
| **Wheat** | Rabi (Oct–Nov) | 125 | 450 mm | 4.8 t/ha | 6.0–7.5 |
| **Sugarcane** | Feb–Mar / Oct–Nov | 330 | 1,500 mm | 85.0 t/ha | 6.5–7.5 |
| **Cotton** | Kharif / summer irrigated | 165 | 700 mm | 2.0 t/ha | 6.0–8.0 |
| **Maize** | Kharif / Rabi | 100 | 500 mm | 4.5 t/ha | 5.8–7.5 |
| **Tomato** | Jun–Jul, Oct–Nov, Feb–Mar | 120 | 600 mm | 40.0 t/ha | 6.0–7.0 |
| **Onion** | Rabi / Kharif | 130 | 500 mm | 22.0 t/ha | 6.0–7.5 |
| **Potato** | Rabi (Oct–Nov) | 95 | 500 mm | 30.0 t/ha | 5.5–6.8 |
| **Groundnut** | Kharif / Summer | 110 | 480 mm | 2.2 t/ha | 6.0–7.5 |
| **Soybean** | Kharif (Jun–Jul) | 100 | 550 mm | 2.8 t/ha | 6.0–7.8 |
| **Chilli** | Kharif / Feb–Mar | 150 | 550 mm | 2.5 t/ha | 6.0–7.5 |
| **Turmeric** | South Monsoon (May–Jun) | 240 | 1,200 mm | 25.0 t/ha | 5.5–7.5 |
| **Banana** | Year-round (drip) | 330 | 1,800 mm | 60.0 t/ha | 6.0–7.5 |
| **Mango** | Perennial (harvest Apr–Jun) | 150 | 900 mm | 12.0 t/ha | 6.0–7.5 |
| **Mustard / Canola** | Rabi (Oct–Nov) | 115 | 280 mm | 2.0 t/ha | 6.0–7.5 |

### 48-Class AI Disease Vision Taxonomy

Defined in `backend/app/ml/disease_detector.py` (`DISEASE_KNOWLEDGE_BASE`):

- **38 PlantVillage MobileNetV2 Classes**:
  - **Apple**: Apple Scab, Black Rot, Cedar Apple Rust, Healthy
  - **Blueberry**: Healthy
  - **Cherry**: Powdery Mildew, Healthy
  - **Corn (Maize)**: Cercospora / Gray Leaf Spot, Common Rust, Northern Leaf Blight, Healthy
  - **Grape**: Black Rot, Esca (Black Measles), Isariopsis Leaf Spot, Healthy
  - **Citrus (Orange)**: Citrus Greening (HLB)
  - **Peach**: Bacterial Spot, Healthy
  - **Bell Pepper**: Bacterial Spot, Healthy
  - **Potato**: Early Blight, Late Blight, Healthy
  - **Raspberry**: Healthy
  - **Soybean**: Healthy
  - **Squash**: Powdery Mildew
  - **Strawberry**: Leaf Scorch, Healthy
  - **Tomato**: Bacterial Spot, Early Blight, Late Blight, Leaf Mold, Septoria Leaf Spot, Two-Spotted Spider Mite, Target Spot, Yellow Leaf Curl Virus (TYLCV), Mosaic Virus (ToMV), Healthy
- **10 Extended Agronomic Cereal & Cash-Crop Classes** (activated via specialized morphological/spectral classifier on crop hints):
  - **Rice (Paddy)**: Rice Blast, Bacterial Leaf Blight (BLB), Brown Spot, Healthy
  - **Sugarcane**: Red Rot, Healthy
  - **Cotton**: Cotton Leaf Curl Virus (CLCuV), Healthy
  - **Wheat**: Wheat Stripe / Yellow Rust, Healthy

### 23-Language Interface & Voice I/O

Locale JSON files live in `web-app/src/lib/i18n/locales/*.json` (154 English keys). Coverage is computed dynamically at build/runtime by `web-app/src/lib/i18n/index.ts`, with missing keys gracefully falling back to English, while `/chatbot/ask` instructs the advisor to reply directly in the selected language and `web-app/src/lib/voice.ts` maps locales to Web Speech BCP-47 tags:

| Code | Language | Coverage | Code | Language | Coverage |
| :--- | :--- | :---: | :--- | :--- | :---: |
| `en` | English | 100% | `or` | ଓଡ଼ିଆ (Odia) | 20% |
| `hi` | हिन्दी (Hindi) | 90% | `brx` | बर॑ (Bodo) | 17% |
| `kn` | ಕನ್ನಡ (Kannada) | 86% | `doi` | डोगरी (Dogri) | 17% |
| `ta` | தமிழ் (Tamil) | 60% | `kok` | कोंकणी (Konkani) | 17% |
| `te` | తెలుగు (Telugu) | 49% | `ks` | کٲشُر (Kashmiri) | 17% |
| `ml` | മലയാളം (Malayalam) | 33% | `mai` | मैथिली (Maithili) | 17% |
| `bn` | বাংলা (Bengali) | 31% | `mni` | মৈতৈলোন্ (Manipuri) | 17% |
| `mr` | मराठी (Marathi) | 31% | `ne` | नेपाली (Nepali) | 17% |
| `gu` | ગુજરાતી (Gujarati) | 29% | `sa` | संस्कृतम् (Sanskrit) | 17% |
| `pa` | ਪੰਜਾਬੀ (Punjabi) | 23% | `sat` | ᱥᱟᱱᱛᱟᱲᱤ (Santali) | 17% |
| `ur` | اردو (Urdu) | 22% | `sd` | سنڌي (Sindhi) | 17% |
| `as` | অসমীয়া (Assamese) | 20% | | | |

**Adding or Updating Translations:**

1. Add or edit keys in `web-app/src/lib/i18n/locales/<code>.json` (matching the dot-namespaced keys in `en.json`).
2. If adding a brand-new language code, register it in `LOCALES` and `LABELS` inside `web-app/src/lib/i18n/index.ts` (and optionally add its speech tag in `web-app/src/lib/voice.ts` and backend language mapping in `backend/app/api/routes/chatbot.py`).
3. To re-sync translations ported from the legacy `frontend/translations.js`, run:

```bash
npm --prefix web-app run i18n:port
```

---

## ML Training & Testing

### Retraining Sensor ML Models

The pre-trained `.joblib` files in `backend/models/` can be regenerated from `backend/data/irrigation.csv` (requires `scikit-learn`, `joblib`, `pandas`, `matplotlib`):

```powershell
cd backend
..\venv\Scripts\Activate.ps1

# Trains 200-tree Random Forest pump classifier -> models/pump_classifier.joblib + confusion matrix/feature plots
python train_pump_classifier.py

# Trains KMeans (k=2..6 via silhouette) + Isolation Forest + StandardScaler -> models/*.joblib + cluster plot
python train_sensors.py
```

Outputs are saved to `backend/models/` and `backend/results/`.

### Running Backend & Frontend Checks

```powershell
# Backend tests (from backend/)
cd backend
..\venv\Scripts\Activate.ps1

# Full test suite (9 test modules)
pytest tests -v

# Lightweight suite without heavy ML/rasterio tests
pytest tests --ignore=tests/test_disease.py --ignore=tests/test_sentinel_processor.py -v

# Standalone disease pipeline verification script
python scripts\test_disease_model.py
```

```powershell
# Frontend checks (from web-app/)
cd web-app
npm run typecheck    # Next typegen + TypeScript check
npm run lint         # ESLint
npm run build        # Production Next.js build
```

---

## Firebase, Data Connect & Production Notes

- **Firebase Project Configuration**: `.firebaserc` points `default` to `smart-harvest-4cba4`. Security rules in `firestore.rules` and `storage.rules` require authenticated requests (`request.auth != null`).
- **Firebase Hosting (`firebase.json`)**: Currently configured with `"public": "."` to serve the legacy static files at the repository root (ignoring `web-app/**`, `backend/**`, `frontend/**`, `dataconnect/**`). To deploy the Next.js dashboard (`web-app/`), host it on a Node-capable platform (e.g., Vercel, Cloud Run, Firebase App Hosting) or run `npm --prefix web-app run build && npm --prefix web-app run start` (defaults to port `5500`; pass `-- -p 5600` to serve on `5600`, which is also pre-allowed in `backend/app/main.py`).
- **Firebase Data Connect (`dataconnect/`)**: Defines a Cloud SQL PostgreSQL schema (`Farm`, `Zone`, `Sensor`, `HarvestTask`, `YieldRecord`) in `dataconnect/schema/schema.gql` along with connector queries/mutations in `dataconnect/example/` and generated TypeScript/React clients in `web-app/src/dataconnect-generated/`.
- **Production Hardening Checklist**:
  1. Set `ALLOW_DEV_AUTH=false` and `DEBUG=false` in `backend/.env`.
  2. Supply a matching Firebase service-account JSON (`FIREBASE_CREDENTIALS_PATH`) or service-account env vars if writing to Firestore/Cloud Storage.
  3. Restrict `ALLOWED_ORIGINS` in `backend/.env` and `backend/app/main.py` to your deployed frontend domain(s).
  4. Configure at least one LLM key (`OPENROUTER_API_KEY` or `GEMINI_API_KEY`) and optionally GEE credentials (`GEE_PROJECT_ID`, `GEE_SERVICE_ACCOUNT`) for live satellite composites and generative advisor replies.
