// ═══════════════════════════════════════════════════════════════════════════
// Smart Harvest — Firebase Bridge
// ═══════════════════════════════════════════════════════════════════════════
// This module bridges the ESM Firebase modules with the non-module app.js.
// It imports all Firebase functions and exposes them on `window.SmartHarvestFB`
// so app.js can use them without being an ESM module itself.
// ═══════════════════════════════════════════════════════════════════════════

import { auth, db, storage } from "./firebase-config.js";

import {
  signUpWithEmail,
  signInWithEmail,
  resetPassword,
  signInWithGoogle,
  sendPhoneOTP,
  verifyOTP,
  initRecaptcha,
  logout,
  getIdToken,
  getCurrentUser,
  onAuthStateChanged,
  validateEmail,
  validatePassword,
  validatePhone,
} from "./firebase-auth.js";

import {
  COLLECTIONS,
  createOrUpdateUser,
  getUserProfile,
  createOrUpdateFarmer,
  getFarmerProfile,
  getFarmerByUserId,
  getUserFarms,
  getFarmById,
  createFarm,
  updateFarm,
  saveSensorReading,
  getSensorHistory,
  onSensorDataUpdate,
  saveWeatherData,
  getWeatherHistory,
  createAlert,
  getUserAlerts,
  markAlertRead,
  onAlertsUpdate,
  saveCropAnalysis,
  getCropAnalysisHistory,
  saveSatelliteImage,
  getSatelliteHistory,
  saveRecommendation,
  getFarmRecommendations,
  saveFertilizerRecommendation,
  getFertilizerHistory,
  saveIrrigationRecord,
  getIrrigationHistory,
  saveSoilData,
  getSoilHistory,
  saveCrop,
  getFarmCrops,
  addDocument,
  getDocument,
  setDocument,
  updateDocument,
  deleteDocument,
  queryByUser,
  queryByFarm,
} from "./firebase-db.js";

import {
  uploadCropImage,
  uploadSatelliteImage,
  uploadSoilReport,
  uploadWithProgress,
  deleteFile,
  listCropImages,
  listSatelliteImages,
} from "./firebase-storage.js";


// ═══════════════════════════════════════════════════════════════════════════
// Expose everything on window.SmartHarvestFB
// ═══════════════════════════════════════════════════════════════════════════

window.SmartHarvestFB = {
  // Firebase instances
  auth,
  db,
  storage,

  // Auth
  signUpWithEmail,
  signInWithEmail,
  resetPassword,
  signInWithGoogle,
  sendPhoneOTP,
  verifyOTP,
  initRecaptcha,
  logout,
  getIdToken,
  getCurrentUser,
  onAuthStateChanged,
  validateEmail,
  validatePassword,
  validatePhone,

  // Firestore — generic
  COLLECTIONS,
  addDocument,
  getDocument,
  setDocument,
  updateDocument,
  deleteDocument,
  queryByUser,
  queryByFarm,

  // Firestore — users
  createOrUpdateUser,
  getUserProfile,

  // Firestore — farmers
  createOrUpdateFarmer,
  getFarmerProfile,
  getFarmerByUserId,

  // Firestore — farms
  getUserFarms,
  getFarmById,
  createFarm,
  updateFarm,

  // Firestore — sensor data
  saveSensorReading,
  getSensorHistory,
  onSensorDataUpdate,

  // Firestore — weather
  saveWeatherData,
  getWeatherHistory,

  // Firestore — alerts (real-time)
  createAlert,
  getUserAlerts,
  markAlertRead,
  onAlertsUpdate,

  // Firestore — crop analysis
  saveCropAnalysis,
  getCropAnalysisHistory,

  // Firestore — satellite
  saveSatelliteImage,
  getSatelliteHistory,

  // Firestore — recommendations
  saveRecommendation,
  getFarmRecommendations,

  // Firestore — fertilizer
  saveFertilizerRecommendation,
  getFertilizerHistory,

  // Firestore — irrigation
  saveIrrigationRecord,
  getIrrigationHistory,

  // Firestore — soil
  saveSoilData,
  getSoilHistory,

  // Firestore — crops
  saveCrop,
  getFarmCrops,

  // Storage
  uploadCropImage,
  uploadSatelliteImage,
  uploadSoilReport,
  uploadWithProgress,
  deleteFile,
  listCropImages,
  listSatelliteImages,
};


// ═══════════════════════════════════════════════════════════════════════════
// Auth State Listener — connects Firebase Auth to app.js state
// ═══════════════════════════════════════════════════════════════════════════

onAuthStateChanged(async (user) => {
  if (user) {
    // User is signed in — sync with app.js state
    let idToken = "";
    try {
      idToken = await getIdToken();
    } catch (_) { /* non-critical */ }

    // Update the app state (app.js defines `state` globally)
    if (typeof state !== "undefined") {
      state.authToken = idToken;
      state.firebaseUser = {
        uid: user.uid,
        email: user.email,
        displayName: user.displayName || "",
        phoneNumber: user.phoneNumber || "",
        photoURL: user.photoURL || "",
      };
    }
    localStorage.setItem("smartHarvestAuthToken", idToken);

    // ── TRANSITION TO DASHBOARD IMMEDIATELY ──
    const loginPage = document.getElementById("loginPage");
    const appDashboard = document.getElementById("appDashboard");
    if (loginPage && loginPage.style.display !== "none") {
      loginPage.style.opacity = "0";
      setTimeout(() => {
        loginPage.style.display = "none";
        loginPage.style.opacity = "1";
        if (appDashboard) {
          appDashboard.style.display = "flex";
          appDashboard.classList.add("fade-in");
          setTimeout(() => appDashboard.classList.remove("fade-in"), 500);
        }
        // Also hide hero page if visible
        const heroPage = document.getElementById("heroPage");
        if (heroPage) heroPage.style.display = "none";
      }, 350);
    }

    // Update greeting with user name
    const homeTitle = document.getElementById("homeTitle");
    if (homeTitle) {
      const h = new Date().getHours();
      const greet = h < 12 ? "Good Morning" : h < 17 ? "Good Afternoon" : "Good Evening";
      const displayName = user.displayName || user.email?.split("@")[0] || "Farmer";
      homeTitle.textContent = `${greet}, ${displayName} 👋`;
    }

    // Update sidebar user info
    const sidebarUserName = document.querySelector(".sidebar-user-name");
    if (sidebarUserName) {
      sidebarUserName.textContent = user.displayName || user.email?.split("@")[0] || "Farmer";
    }

    console.info("[Bridge] User authenticated:", user.email);

    // ── BACKGROUND: sync user to Firestore (non-blocking) ──
    createOrUpdateUser(user.uid, {
      email: user.email || "",
      displayName: user.displayName || user.email?.split("@")[0] || "",
      phone: user.phoneNumber || "",
      photoURL: user.photoURL || "",
      role: "FARMER",
    }).catch(err => {
      console.warn("[Bridge] Could not sync user to Firestore:", err.message);
    });

    // Setup real-time listeners for alerts
    try {
      onAlertsUpdate(user.uid, (alerts) => {
        if (alerts.length > 0 && typeof showToast === "function") {
          showToast(`🔔 ${alerts.length} new alert${alerts.length > 1 ? "s" : ""}`);
        }
      });
    } catch (_) { /* non-critical */ }

  } else {
    // User is signed out — show login page
    if (typeof state !== "undefined") {
      state.authToken = "";
      state.firebaseUser = null;
    }
    localStorage.removeItem("smartHarvestAuthToken");

    const loginPage = document.getElementById("loginPage");
    const appDashboard = document.getElementById("appDashboard");
    const heroPage = document.getElementById("heroPage");

    if (appDashboard) appDashboard.style.display = "none";
    if (heroPage) heroPage.style.display = "none";
    if (loginPage) loginPage.style.display = "flex";

    console.info("[Bridge] User signed out");
  }
});

// Dispatch an event to let app.js know Firebase is ready
window.dispatchEvent(new CustomEvent("firebase-ready"));
console.info("[Bridge] Firebase bridge loaded — window.SmartHarvestFB available");
