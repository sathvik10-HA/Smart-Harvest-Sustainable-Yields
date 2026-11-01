// ═══════════════════════════════════════════════════════════════════════════
// Smart Harvest — Firebase SDK Initialization (Modular API)
// ═══════════════════════════════════════════════════════════════════════════
// Uses Firebase JS SDK v10 via CDN ESM imports.
// All Firebase services are initialized here and exported for use by
// firebase-auth.js, firebase-db.js, and firebase-storage.js.
// ═══════════════════════════════════════════════════════════════════════════

import { initializeApp }   from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth }         from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore }    from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { getStorage }      from "https://www.gstatic.com/firebasejs/10.12.2/firebase-storage.js";

// ── Read config from env-config.js (loaded before this module) ──────────
const firebaseConfig = window.__FIREBASE_CONFIG__ || {};

if (!firebaseConfig.apiKey || firebaseConfig.apiKey.includes("XXXX")) {
  console.warn(
    "[Smart Harvest] Firebase config not set. " +
    "Edit env-config.js with your Firebase project credentials. " +
    "Auth and Firestore will operate in offline/demo mode."
  );
}

// ── Initialize Firebase App ─────────────────────────────────────────────
let app  = null;
let auth = null;
let db   = null;
let storage = null;

try {
  app     = initializeApp(firebaseConfig);
  auth    = getAuth(app);
  db      = getFirestore(app);
  storage = getStorage(app);
  console.info("[Smart Harvest] Firebase SDK initialized successfully.");
} catch (err) {
  console.error("[Smart Harvest] Firebase initialization failed:", err);
}

// ── Export Firebase instances ────────────────────────────────────────────
export { app, auth, db, storage };
export default app;
