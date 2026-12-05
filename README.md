# Smart Harvest

Precision-agriculture platform: a FastAPI intelligence backend and a Next.js
farmer dashboard. Satellite NDVI (Sentinel-2), weather, IoT soil readings, a
disease-vision model, a decision-support engine, an LLM farm advisor with voice
input/output, crop yield prediction, and last-year-vs-this-year season
comparison — with a 23-language Indian interface.

## Project layout

- `web-app/` — **active frontend** (Next.js 16, App Router, Tailwind)
- `backend/` — FastAPI intelligence backend (see `backend/README.md`)
- `frontend/` — legacy static HTML/JS app, kept as a migration reference only
- `firestore.rules`, `storage.rules` — Firebase security rules
- `firebase.json`, `.firebaserc` — Firebase hosting/project wiring
- `start-dev.ps1` — one-command dev launcher (backend + web app)

## Quick start (Windows / PowerShell)

### Prerequisites

- Python 3.11 or newer
- Node.js 20.9 or newer, with npm

### First-time setup

Run these commands from the repository root to create the Python environment
and install the backend and web app dependencies:

```powershell
python -m venv venv
.\venv\Scripts\python.exe -m pip install -r backend\requirements.txt
npm --prefix web-app install
```

Backend integrations can be configured by copying `backend\.env.example` to
`backend\.env` and adding your own credentials. This is optional for local
development; the app has credential-free fallbacks for its core demo flows.

### Start the app

```powershell
.\start-dev.ps1          # backend on :8000, web app on :5500
.\start-dev.ps1 -Stop    # stop only the servers this script started
```

Then open <http://localhost:5500>. The dashboard talks to the API at
`http://127.0.0.1:8000/api/v1` (interactive docs at `/docs`).

Without any credentials configured the app still runs end-to-end: weather uses
the keyless Open-Meteo API, NDVI falls back to a deterministic seasonal model,
the datastore uses an in-memory store, and the advisor uses a rule-based reply
grounded in live field data. Add real keys in `backend/.env` to upgrade each.

### Manual start

```powershell
# Backend
cd backend
..\venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000

# Web app (separate terminal)
cd web-app
npm install
npm run dev        # http://localhost:5500
```

## Key features

- **Polygon field mapping** — draw boundaries on the map; area is computed and
  the boundary is persisted and linked to NDVI, weather, and yield analysis.
- **Correct NDVI** — `(NIR − Red) / (NIR + Red)` band math with cloud masking
  and per-polygon zonal statistics (Sentinel-2 via Google Earth Engine).
- **Crop-based guidance** — a 15-crop knowledge base drives per-stage irrigation,
  nutrition, pest/disease watch, and harvest signals.
- **Yield prediction** — a ridge-regression model (log-space design matrix) that
  refits itself as real harvest records come in.
- **Weather / soil / rain advice** — threshold rules over live weather and IoT
  soil readings, overlaid with crop-specific advice.
- **Season comparison** — stores historical NDVI/yield per field and charts
  last-year-vs-this-year.
- **Chatbot + voice assistant** — multilingual LLM advisor with browser
  speech-to-text (mic) and text-to-speech (speaker) on the recommendations page.
- **23-language interface** — English plus the 22 languages listed in India's
  Eighth Schedule, including Nepali. Locale strings live in
  `web-app/src/lib/i18n/locales/*.json`; coverage is computed dynamically and
  shown in the language picker. Untranslated strings fall back to English.

## Adding a language

1. Drop a `web-app/src/lib/i18n/locales/<code>.json` file (dot-namespaced keys).
2. Register `<code>` in `LOCALES` and `LABELS` in `web-app/src/lib/i18n/index.ts`.

Coverage recomputes automatically and every picker picks it up.

## Testing

### Firebase Security Rules

Run the ownership checks against the local Auth, Firestore, and Storage
emulators from the repository root. This uses a demo project and does not
deploy rules or access production data:

```powershell
npx -y firebase-tools@latest emulators:exec --only auth,firestore,storage --project demo-smart-harvest 'node backend/tests/firebase-rules-smoke-test.cjs'
```

Only deploy the rules after reviewing them and confirming the emulator tests
pass.

Client-side writes to farm and sensor data are intentionally denied; those
operations should go through the FastAPI backend. Firebase Admin SDK calls
from the backend bypass Firestore and Storage Security Rules, so backend
authentication and ownership checks remain necessary.

```powershell
cd backend
..\venv\Scripts\activate
pytest tests                 # full suite
# heavy ML/image tests (disease, sentinel processor) need TensorFlow/rasterio:
pytest tests --ignore=tests/test_disease.py --ignore=tests/test_sentinel_processor.py

cd ..\web-app
npm run build                # type-check + production build
```
