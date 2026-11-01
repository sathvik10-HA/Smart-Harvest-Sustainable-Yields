// ═══════════════════════════════════════════════════════════════════════════
// Smart Harvest — Frontend Environment Configuration
// ═══════════════════════════════════════════════════════════════════════════
// This file holds the Firebase Web App configuration.
//
// IMPORTANT: Firebase web config keys (apiKey, authDomain, projectId, etc.)
// are NOT secrets — they are designed to be public in client-side code.
// Security is enforced by Firebase Security Rules, NOT by hiding these keys.
//
// Replace the placeholder values below with your actual Firebase project
// settings from: Firebase Console → Project Settings → General → Your apps
// ═══════════════════════════════════════════════════════════════════════════

window.__FIREBASE_CONFIG__ = {
  apiKey:            "AIzaSyBCfyBsKbTCmDxtv3Q4IVfp_1haO3S5ymI",
  authDomain:        "smart-harvest-4cba4.firebaseapp.com",
  projectId:         "smart-harvest-4cba4",
  storageBucket:     "smart-harvest-4cba4.firebasestorage.app",
  messagingSenderId: "440350198590",
  appId:             "1:440350198590:web:c10cfb3a786655e4c43a6f"
};

// WeatherAPI.com key (used for real-time weather & forecasts)
window.__WEATHER_API_KEY__ = "359241cb694b4031870163453262308";

// Google Earth Engine API Key (used for NDVI tile overlays)
window.__GEE_API_KEY__ = "AIzaSyAF2KvE_6PiOsOXbVwMVFGVivOlmIx7vwg";

// Backend API base URL (keep in sync with FastAPI server)
window.__API_BASE_URL__ = "http://localhost:8000";
