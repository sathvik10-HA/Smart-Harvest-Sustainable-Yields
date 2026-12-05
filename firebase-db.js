// ═══════════════════════════════════════════════════════════════════════════
// Smart Harvest — Firestore Client-Side Database Module
// ═══════════════════════════════════════════════════════════════════════════
// Provides CRUD helpers and real-time listeners for all 13 Firestore
// collections. Uses the Firebase JS SDK modular API.
// ═══════════════════════════════════════════════════════════════════════════

import { auth, db } from "./firebase-config.js";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  Timestamp,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";


// ═══════════════════════════════════════════════════════════════════════════
// COLLECTION NAMES (centralised constants)
// ═══════════════════════════════════════════════════════════════════════════

const COLLECTIONS = {
  USERS:                     "users",
  FARMERS:                   "farmers",
  FARMS:                     "farms",
  CROPS:                     "crops",
  CROP_ANALYSIS:             "crop_analysis",
  SATELLITE_IMAGES:          "satellite_images",
  SENSOR_DATA:               "sensor_data",
  SOIL_DATA:                 "soil_data",
  WEATHER_DATA:              "weather_data",
  ALERTS:                    "alerts",
  RECOMMENDATIONS:           "recommendations",
  FERTILIZER_RECOMMENDATIONS: "fertilizer_recommendations",
  IRRIGATION_RECORDS:        "irrigation_records",
};


// ═══════════════════════════════════════════════════════════════════════════
// GENERIC HELPERS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Create or overwrite a document with a specific ID.
 */
async function setDocument(collectionName, docId, data) {
  if (!db) throw new Error("Firestore not initialized");
  const ref = doc(db, collectionName, docId);
  await setDoc(ref, {
    ...data,
    updatedAt: serverTimestamp(),
  }, { merge: true });
  return { id: docId, ...data };
}

async function upsertProfileDocument(collectionName, docId, data) {
  if (!db) throw new Error("Firestore not initialized");
  const ref = doc(db, collectionName, docId);
  let savedData;

  await runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(ref);
    savedData = {
      ...data,
      createdAt: snapshot.exists()
        ? snapshot.data().createdAt
        : serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    transaction.set(ref, savedData, { merge: true });
  });

  return { id: docId, ...savedData };
}

/**
 * Add a document with auto-generated ID.
 */
async function addDocument(collectionName, data) {
  if (!db) throw new Error("Firestore not initialized");
  const ref = await addDoc(collection(db, collectionName), {
    ...data,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return { id: ref.id, ...data };
}

/**
 * Get a single document by ID.
 */
async function getDocument(collectionName, docId) {
  if (!db) return null;
  const ref = doc(db, collectionName, docId);
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() };
}

/**
 * Update fields in an existing document.
 */
async function updateDocument(collectionName, docId, data) {
  if (!db) throw new Error("Firestore not initialized");
  const ref = doc(db, collectionName, docId);
  await updateDoc(ref, {
    ...data,
    updatedAt: serverTimestamp(),
  });
  return { id: docId, ...data };
}

/**
 * Delete a document.
 */
async function deleteDocument(collectionName, docId) {
  if (!db) throw new Error("Firestore not initialized");
  const ref = doc(db, collectionName, docId);
  await deleteDoc(ref);
  return true;
}

/**
 * Query documents by userId.
 */
async function queryByUser(collectionName, userId, sortField = "createdAt", maxResults = 100) {
  if (!db) return [];
  const q = query(
    collection(db, collectionName),
    where("userId", "==", userId),
    orderBy(sortField, "desc"),
    limit(maxResults)
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
}

/**
 * Query documents by farmId.
 */
async function queryByFarm(collectionName, farmId, sortField = "createdAt", maxResults = 100) {
  if (!db) return [];
  const userId = auth?.currentUser?.uid;
  if (!userId) throw new Error("A signed-in Firebase user is required to query farm data.");
  const q = query(
    collection(db, collectionName),
    where("farmId", "==", farmId),
    where("userId", "==", userId),
    orderBy(sortField, "desc"),
    limit(maxResults)
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
}


// ═══════════════════════════════════════════════════════════════════════════
// USERS
// ═══════════════════════════════════════════════════════════════════════════

async function createOrUpdateUser(userId, userData) {
  return upsertProfileDocument(COLLECTIONS.USERS, userId, {
    userId,
    email:             userData.email || "",
    displayName:       userData.displayName || "",
    phone:             userData.phone || "",
    role:              userData.role || "FARMER",
    preferredLanguage: userData.preferredLanguage || "en",
    photoURL:          userData.photoURL || "",
  });
}

async function getUserProfile(userId) {
  return getDocument(COLLECTIONS.USERS, userId);
}


// ═══════════════════════════════════════════════════════════════════════════
// FARMERS
// ═══════════════════════════════════════════════════════════════════════════

async function createOrUpdateFarmer(farmerId, farmerData) {
  return upsertProfileDocument(COLLECTIONS.FARMERS, farmerId, {
    farmerId,
    userId:          farmerData.userId || "",
    fullName:        farmerData.fullName || "",
    phone:           farmerData.phone || "",
    address:         farmerData.address || "",
    state:           farmerData.state || "",
    district:        farmerData.district || "",
    village:         farmerData.village || "",
    totalFarms:      farmerData.totalFarms || 0,
    totalAreaHa:     farmerData.totalAreaHa || 0,
    primaryCrop:     farmerData.primaryCrop || "",
    experienceYears: farmerData.experienceYears || 0,
  });
}

async function getFarmerProfile(farmerId) {
  return getDocument(COLLECTIONS.FARMERS, farmerId);
}

async function getFarmerByUserId(userId) {
  const results = await queryByUser(COLLECTIONS.FARMERS, userId, "createdAt", 1);
  return results.length > 0 ? results[0] : null;
}


// ═══════════════════════════════════════════════════════════════════════════
// FARMS
// ═══════════════════════════════════════════════════════════════════════════

async function getUserFarms(userId) {
  return queryByUser(COLLECTIONS.FARMS, userId);
}

async function getFarmById(farmId) {
  return getDocument(COLLECTIONS.FARMS, farmId);
}

async function createFarm(farmData) {
  return addDocument(COLLECTIONS.FARMS, farmData);
}

async function updateFarm(farmId, data) {
  return updateDocument(COLLECTIONS.FARMS, farmId, data);
}


// ═══════════════════════════════════════════════════════════════════════════
// SENSOR DATA — Real-time IoT readings
// ═══════════════════════════════════════════════════════════════════════════

async function saveSensorReading(data) {
  return addDocument(COLLECTIONS.SENSOR_DATA, {
    farmId:           data.farmId || "",
    userId:           data.userId || "",
    soilMoisturePct:  data.soilMoisturePct || data.soil_moisture_pct || 0,
    soilTempC:        data.soilTempC || data.soil_temp_c || 0,
    airHumidityPct:   data.airHumidityPct || data.air_humidity_pct || 0,
    soilPh:           data.soilPh || data.soil_ph || 0,
    soilNitrogenPpm:  data.soilNitrogenPpm || data.soil_nitrogen_ppm || 0,
    soilPhosphorusPpm: data.soilPhosphorusPpm || data.soil_phosphorus_ppm || 0,
    soilPotassiumPpm: data.soilPotassiumPpm || data.soil_potassium_ppm || 0,
    airTempC:         data.airTempC || data.air_temp_c || 0,
    source:           data.source || "smart_simulation",
    timestamp:        data.timestamp || new Date().toISOString(),
  });
}

async function getSensorHistory(farmId, maxResults = 50) {
  return queryByFarm(COLLECTIONS.SENSOR_DATA, farmId, "createdAt", maxResults);
}

/**
 * Real-time listener for latest sensor data on a farm.
 * Returns unsubscribe function.
 */
function onSensorDataUpdate(farmId, callback) {
  if (!db) return () => {};
  const userId = auth?.currentUser?.uid;
  if (!userId) throw new Error("A signed-in Firebase user is required to listen to sensor data.");
  const q = query(
    collection(db, COLLECTIONS.SENSOR_DATA),
    where("farmId", "==", farmId),
    where("userId", "==", userId),
    orderBy("createdAt", "desc"),
    limit(5)
  );
  return onSnapshot(q, (snapshot) => {
    const readings = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
    callback(readings);
  }, (error) => {
    console.error("[Firestore] Sensor data listener error:", error);
  });
}


// ═══════════════════════════════════════════════════════════════════════════
// WEATHER DATA
// ═══════════════════════════════════════════════════════════════════════════

async function saveWeatherData(data) {
  return addDocument(COLLECTIONS.WEATHER_DATA, data);
}

async function getWeatherHistory(farmId, maxResults = 20) {
  return queryByFarm(COLLECTIONS.WEATHER_DATA, farmId, "createdAt", maxResults);
}


// ═══════════════════════════════════════════════════════════════════════════
// ALERTS — Real-time farming alerts
// ═══════════════════════════════════════════════════════════════════════════

async function createAlert(alertData) {
  return addDocument(COLLECTIONS.ALERTS, {
    farmId:   alertData.farmId || "",
    userId:   alertData.userId || "",
    type:     alertData.type || "SYSTEM",
    severity: alertData.severity || "INFO",
    title:    alertData.title || "",
    message:  alertData.message || "",
    isRead:   false,
    source:   alertData.source || "system",
  });
}

async function getUserAlerts(userId, maxResults = 50) {
  return queryByUser(COLLECTIONS.ALERTS, userId, "createdAt", maxResults);
}

async function markAlertRead(alertId) {
  return updateDocument(COLLECTIONS.ALERTS, alertId, { isRead: true });
}

/**
 * Real-time listener for user alerts.
 * Returns unsubscribe function.
 */
function onAlertsUpdate(userId, callback) {
  if (!db) return () => {};
  const q = query(
    collection(db, COLLECTIONS.ALERTS),
    where("userId", "==", userId),
    where("isRead", "==", false),
    orderBy("createdAt", "desc"),
    limit(20)
  );
  return onSnapshot(q, (snapshot) => {
    const alerts = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
    callback(alerts);
  }, (error) => {
    console.error("[Firestore] Alerts listener error:", error);
  });
}


// ═══════════════════════════════════════════════════════════════════════════
// CROP ANALYSIS
// ═══════════════════════════════════════════════════════════════════════════

async function saveCropAnalysis(data) {
  return addDocument(COLLECTIONS.CROP_ANALYSIS, data);
}

async function getCropAnalysisHistory(farmId, maxResults = 20) {
  return queryByFarm(COLLECTIONS.CROP_ANALYSIS, farmId, "createdAt", maxResults);
}


// ═══════════════════════════════════════════════════════════════════════════
// SATELLITE IMAGES
// ═══════════════════════════════════════════════════════════════════════════

async function saveSatelliteImage(data) {
  return addDocument(COLLECTIONS.SATELLITE_IMAGES, data);
}

async function getSatelliteHistory(farmId, maxResults = 20) {
  return queryByFarm(COLLECTIONS.SATELLITE_IMAGES, farmId, "createdAt", maxResults);
}


// ═══════════════════════════════════════════════════════════════════════════
// RECOMMENDATIONS
// ═══════════════════════════════════════════════════════════════════════════

async function saveRecommendation(data) {
  return addDocument(COLLECTIONS.RECOMMENDATIONS, data);
}

async function getFarmRecommendations(farmId, maxResults = 10) {
  return queryByFarm(COLLECTIONS.RECOMMENDATIONS, farmId, "createdAt", maxResults);
}


// ═══════════════════════════════════════════════════════════════════════════
// FERTILIZER RECOMMENDATIONS
// ═══════════════════════════════════════════════════════════════════════════

async function saveFertilizerRecommendation(data) {
  return addDocument(COLLECTIONS.FERTILIZER_RECOMMENDATIONS, data);
}

async function getFertilizerHistory(farmId, maxResults = 10) {
  return queryByFarm(COLLECTIONS.FERTILIZER_RECOMMENDATIONS, farmId, "createdAt", maxResults);
}


// ═══════════════════════════════════════════════════════════════════════════
// IRRIGATION RECORDS
// ═══════════════════════════════════════════════════════════════════════════

async function saveIrrigationRecord(data) {
  return addDocument(COLLECTIONS.IRRIGATION_RECORDS, data);
}

async function getIrrigationHistory(farmId, maxResults = 20) {
  return queryByFarm(COLLECTIONS.IRRIGATION_RECORDS, farmId, "createdAt", maxResults);
}


// ═══════════════════════════════════════════════════════════════════════════
// SOIL DATA
// ═══════════════════════════════════════════════════════════════════════════

async function saveSoilData(data) {
  return addDocument(COLLECTIONS.SOIL_DATA, data);
}

async function getSoilHistory(farmId, maxResults = 20) {
  return queryByFarm(COLLECTIONS.SOIL_DATA, farmId, "createdAt", maxResults);
}


// ═══════════════════════════════════════════════════════════════════════════
// CROPS
// ═══════════════════════════════════════════════════════════════════════════

async function saveCrop(data) {
  return addDocument(COLLECTIONS.CROPS, data);
}

async function getFarmCrops(farmId, maxResults = 20) {
  return queryByFarm(COLLECTIONS.CROPS, farmId, "createdAt", maxResults);
}


// ═══════════════════════════════════════════════════════════════════════════
// EXPORTS
// ═══════════════════════════════════════════════════════════════════════════

export {
  // Constants
  COLLECTIONS,

  // Generic
  setDocument,
  addDocument,
  getDocument,
  updateDocument,
  deleteDocument,
  queryByUser,
  queryByFarm,

  // Users
  createOrUpdateUser,
  getUserProfile,

  // Farmers
  createOrUpdateFarmer,
  getFarmerProfile,
  getFarmerByUserId,

  // Farms
  getUserFarms,
  getFarmById,
  createFarm,
  updateFarm,

  // Sensor Data
  saveSensorReading,
  getSensorHistory,
  onSensorDataUpdate,

  // Weather
  saveWeatherData,
  getWeatherHistory,

  // Alerts
  createAlert,
  getUserAlerts,
  markAlertRead,
  onAlertsUpdate,

  // Crop Analysis
  saveCropAnalysis,
  getCropAnalysisHistory,

  // Satellite
  saveSatelliteImage,
  getSatelliteHistory,

  // Recommendations
  saveRecommendation,
  getFarmRecommendations,

  // Fertilizer
  saveFertilizerRecommendation,
  getFertilizerHistory,

  // Irrigation
  saveIrrigationRecord,
  getIrrigationHistory,

  // Soil
  saveSoilData,
  getSoilHistory,

  // Crops
  saveCrop,
  getFarmCrops,
};
