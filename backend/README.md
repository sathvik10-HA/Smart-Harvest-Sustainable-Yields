# Smart Harvest: Spectral Crop Guardianship for Sustainable Yields 🌾

> **Software-Only AI-Powered Precision Agriculture Platform Backend**

Smart Harvest is a modular, secure, and production-ready FastAPI backend designed to act as the central intelligence engine between the Flutter mobile application and cloud intelligence services (Firebase Auth, Cloud Firestore, OpenCV AI Vision, OpenWeatherMap, and Sentinel-2 Satellite NDVI imagery).

> [!IMPORTANT]
> **This is a software-only platform.** There are NO physical IoT hardware, Arduino, ESP8266, Raspberry Pi, or MQTT dependencies required.

---

## 1. Technology Stack

- **Framework**: Python 3.11+, FastAPI, Uvicorn, Pydantic v2, Pydantic-Settings
- **Authentication**: Firebase Authentication & Firebase Admin SDK (JWT verification, Role-based authorization)
- **Database & Storage**: Google Cloud Firestore & Firebase Cloud Storage
- **Computer Vision & AI/ML**: OpenCV, NumPy, Pillow, TensorFlow (Intelligent spectral feature extraction fallback engine included)
- **Satellite Analytics**: Sentinel-2 / Google Earth Engine Multispectral NDVI Engine
- **Weather Services**: OpenWeatherMap API & Automated Severe Weather Alert Engine
- **Testing & Docs**: Pytest, FastAPI TestClient, OpenAPI (Swagger UI & ReDoc)
- **Deployment**: Docker, Docker-Compose

---

## 2. High-Level Architecture

```
Flutter Mobile Application
        │
        ▼ HTTPS REST API (/api/v1)
FastAPI Backend (Port 8000)
        │
        ├──► Firebase Auth (Token Verification Middleware & Role Authorization)
        │
        ├──► AI Disease Detection (OpenCV & TensorFlow Vision Classifier)
        │
        ├──► Weather Engine (OpenWeatherMap API & Automated Alerts)
        │
        ├──► Satellite Engine (Sentinel-2 NDVI Spectral vegetation processor)
        │
        ├──► Decision-Support Recommendation Engine
        │
        └──► Firestore Database & Firebase Storage
```

---

## 3. Directory Structure

```
backend/
├── app/
│   ├── main.py                     # FastAPI entry point & CORS configuration
│   ├── core/                       # Security, config, Firebase Admin, exceptions, logging
│   ├── api/                        # API Dependencies and Router definitions
│   │   └── routes/                 # auth, users, farms, crops, disease, satellite, weather, etc.
│   ├── schemas/                    # Pydantic data schemas
│   ├── services/                   # Business logic services layer
│   ├── ml/                         # OpenCV & TensorFlow disease detection pipeline
│   ├── satellite/                  # GeoJSON geometry & Sentinel-2 NDVI spectral engine
│   ├── weather/                    # OpenWeatherMap client & severe weather alert engine
│   ├── recommendations/            # Decision-support engine (Irrigation, Fertilizer, Care)
│   ├── database/                   # Firestore repository implementations & Storage manager
│   └── utils/                      # Input validators, image preprocessor, geo helpers
├── tests/                          # Complete Pytest test suite
├── .env.example                    # Environment variable template
├── requirements.txt                # Python dependencies
├── Dockerfile                      # Containerization config
├── docker-compose.yml              # Multi-container orchestration
└── README.md
```

---

## 4. Environment Variables Setup

Copy `.env.example` to create `.env`:

```bash
cp .env.example .env
```

Key environment parameters:

```env
APP_NAME="Smart Harvest: Spectral Crop Guardianship"
ENVIRONMENT=development
DEBUG=true
PORT=8000

FIREBASE_PROJECT_ID=smart-harvest-prod
FIREBASE_CREDENTIALS_PATH=app/database/firebase_service_account.json
FIREBASE_STORAGE_BUCKET=smart-harvest-prod.appspot.com

OPENWEATHER_API_KEY=your_openweather_api_key
MODEL_PATH=app/ml/models/crop_disease_model
CONFIDENCE_THRESHOLD=0.60
ALLOWED_ORIGINS=*
```

---

## 5. Local Setup & Running

### Step 1: Create Python Virtual Environment
```powershell
python -m venv venv
.\venv\Scripts\activate
```

### Step 2: Install Dependencies
```powershell
pip install -r requirements.txt
```

### Step 3: Run Backend Server
```powershell
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

Server will be running at `http://localhost:8000`  
Swagger UI Interactive API Docs: `http://localhost:8000/docs`  
ReDoc API Docs: `http://localhost:8000/redoc`

---

## 6. Running Tests

Execute the Pytest test suite:

```powershell
pytest tests -v
```

---

## 7. Docker Deployment

Build and run using Docker Compose:

```bash
docker-compose up --build -d
```

Verify service health:
```bash
curl http://localhost:8000/api/v1/health
```

---

## 8. API Endpoint Quick Reference

| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/health` | System health check | No |
| `GET` | `/api/v1/auth/verify` | Verify Firebase ID Token | Yes |
| `GET` | `/api/v1/users/me` | Get profile | Yes |
| `POST` | `/api/v1/farms` | Create new farm | Yes |
| `GET` | `/api/v1/farms` | List user's farms | Yes |
| `POST` | `/api/v1/farms/{farm_id}/crops` | Register crop to farm | Yes |
| `POST` | `/api/v1/disease/analyze` | Analyze crop leaf image | Yes |
| `GET` | `/api/v1/disease/history` | User leaf scan history | Yes |
| `POST` | `/api/v1/satellite/ndvi` | Run Sentinel NDVI analysis | Yes |
| `GET` | `/api/v1/weather/current` | Real-time weather & alerts | Yes |
| `GET` | `/api/v1/weather/forecast` | 5-Day weather forecast | Yes |
| `GET` | `/api/v1/recommendations/farm/{farm_id}` | Decision-support advice | Yes |
| `GET` | `/api/v1/recommendations/crops` | List supported crops | Yes |
| `GET` | `/api/v1/recommendations/crop/{crop_type}` | Per-crop growth-stage guidance | Yes |
| `GET` | `/api/v1/gee/ndvi/season/{farm_id}` | This-year vs last-year NDVI | Yes |
| `GET` | `/api/v1/yield/model` | Yield model card (features, R²) | Yes |
| `POST` | `/api/v1/yield/predict/{farm_id}` | Predict yield from field signals | Yes |
| `PUT` | `/api/v1/yield/record/{farm_id}` | Record actual harvest (refits model) | Yes |
| `GET` | `/api/v1/yield/history/{farm_id}` | Per-season predicted/recorded yields | Yes |
| `GET` | `/api/v1/weather/advice` | Weather/soil/rain field-work advice | Yes |
| `POST` | `/api/v1/chatbot/ask` | Multilingual LLM farm advisor | Yes |
| `GET` | `/api/v1/reports/farm/{farm_id}` | Farm intelligence report | Yes |
| `GET` | `/api/v1/notifications` | User notifications | Yes |

### Chatbot LLM configuration

The `/chatbot/ask` advisor is configuration-driven — API keys come from the
environment only and are never written into source. Configure one provider in
`backend/.env` (priority order):

```env
OPENROUTER_API_KEY=...        # + CHAT_MODEL=google/gemini-2.5-flash
ANTHROPIC_API_KEY=...         # fallback
GEMINI_API_KEY=...            # fallback (+ GEMINI_MODEL_NAME)
```

With no key set, the advisor returns a deterministic rule-based reply grounded
in the field's live weather, soil, scan and NDVI data.
