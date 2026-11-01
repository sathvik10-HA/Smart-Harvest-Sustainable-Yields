// ═══════════════════════════════════════════════════════════════════════════
// Smart Harvest — Firebase Storage Module
// ═══════════════════════════════════════════════════════════════════════════
// Handles file uploads for crop images, satellite images, and other
// assets. Stores files in Firebase Storage and returns download URLs
// to be saved as references in Firestore documents.
// ═══════════════════════════════════════════════════════════════════════════

import { storage } from "./firebase-config.js";
import {
  ref,
  uploadBytes,
  uploadBytesResumable,
  getDownloadURL,
  deleteObject,
  listAll,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-storage.js";


// ═══════════════════════════════════════════════════════════════════════════
// UPLOAD HELPERS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Upload a crop/disease image to Firebase Storage.
 * Path: users/{userId}/farms/{farmId}/crop-images/{filename}
 *
 * @param {File} file - The image file to upload
 * @param {string} userId - Firebase Auth user ID
 * @param {string} farmId - Farm document ID
 * @param {string} [subFolder="crop-images"] - Subfolder name
 * @returns {Promise<{url: string, path: string}>} Download URL and storage path
 */
async function uploadCropImage(file, userId, farmId, subFolder = "crop-images") {
  if (!storage) throw new Error("Firebase Storage not initialized");
  if (!file) throw new Error("No file provided");
  if (!userId) throw new Error("User ID required");

  // Validate file type
  const validTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
  if (file.type && !validTypes.includes(file.type.toLowerCase())) {
    throw new Error("Invalid file type. Only JPG, PNG, and WEBP images are supported.");
  }

  // Validate file size (max 10MB)
  const MAX_SIZE = 10 * 1024 * 1024;
  if (file.size > MAX_SIZE) {
    throw new Error("File too large. Maximum size is 10MB.");
  }

  const timestamp = Date.now();
  const ext = file.name ? file.name.split(".").pop().toLowerCase() : "jpg";
  const storagePath = `users/${userId}/farms/${farmId || "general"}/${subFolder}/${timestamp}.${ext}`;

  const storageRef = ref(storage, storagePath);
  const snapshot = await uploadBytes(storageRef, file, {
    contentType: file.type || "image/jpeg",
    customMetadata: {
      uploadedBy: userId,
      farmId: farmId || "",
      originalName: file.name || "image",
    },
  });

  const downloadURL = await getDownloadURL(snapshot.ref);
  console.info("[Storage] Image uploaded:", storagePath);

  return {
    url: downloadURL,
    path: storagePath,
    name: file.name || `${timestamp}.${ext}`,
    size: file.size,
    type: file.type,
  };
}

/**
 * Upload a satellite image to Firebase Storage.
 * Path: users/{userId}/farms/{farmId}/satellite-images/{filename}
 */
async function uploadSatelliteImage(file, userId, farmId) {
  return uploadCropImage(file, userId, farmId, "satellite-images");
}

/**
 * Upload a soil report or lab document.
 * Path: users/{userId}/farms/{farmId}/soil-reports/{filename}
 */
async function uploadSoilReport(file, userId, farmId) {
  if (!storage) throw new Error("Firebase Storage not initialized");
  if (!file) throw new Error("No file provided");

  const timestamp = Date.now();
  const ext = file.name ? file.name.split(".").pop().toLowerCase() : "pdf";
  const storagePath = `users/${userId}/farms/${farmId || "general"}/soil-reports/${timestamp}.${ext}`;

  const storageRef = ref(storage, storagePath);
  const snapshot = await uploadBytes(storageRef, file, {
    contentType: file.type || "application/pdf",
    customMetadata: {
      uploadedBy: userId,
      farmId: farmId || "",
    },
  });

  const downloadURL = await getDownloadURL(snapshot.ref);
  return { url: downloadURL, path: storagePath };
}

/**
 * Upload with progress tracking (for large files).
 *
 * @param {File} file
 * @param {string} storagePath
 * @param {function} onProgress - Callback receiving (percent: number)
 * @returns {Promise<{url: string, path: string}>}
 */
async function uploadWithProgress(file, storagePath, onProgress = () => {}) {
  if (!storage) throw new Error("Firebase Storage not initialized");

  const storageRef = ref(storage, storagePath);
  const uploadTask = uploadBytesResumable(storageRef, file, {
    contentType: file.type || "application/octet-stream",
  });

  return new Promise((resolve, reject) => {
    uploadTask.on(
      "state_changed",
      (snapshot) => {
        const percent = Math.round(
          (snapshot.bytesTransferred / snapshot.totalBytes) * 100
        );
        onProgress(percent);
      },
      (error) => {
        console.error("[Storage] Upload failed:", error);
        reject(error);
      },
      async () => {
        const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
        resolve({ url: downloadURL, path: storagePath });
      }
    );
  });
}


// ═══════════════════════════════════════════════════════════════════════════
// DELETE HELPERS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Delete a file from Firebase Storage by path.
 */
async function deleteFile(storagePath) {
  if (!storage) throw new Error("Firebase Storage not initialized");
  const storageRef = ref(storage, storagePath);
  await deleteObject(storageRef);
  console.info("[Storage] File deleted:", storagePath);
}


// ═══════════════════════════════════════════════════════════════════════════
// LIST HELPERS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * List all files under a storage path.
 */
async function listFiles(storagePath) {
  if (!storage) return [];
  const storageRef = ref(storage, storagePath);
  const result = await listAll(storageRef);
  const files = [];
  for (const itemRef of result.items) {
    const url = await getDownloadURL(itemRef);
    files.push({
      name: itemRef.name,
      path: itemRef.fullPath,
      url,
    });
  }
  return files;
}

/**
 * List all crop images for a farm.
 */
async function listCropImages(userId, farmId) {
  return listFiles(`users/${userId}/farms/${farmId}/crop-images`);
}

/**
 * List all satellite images for a farm.
 */
async function listSatelliteImages(userId, farmId) {
  return listFiles(`users/${userId}/farms/${farmId}/satellite-images`);
}


// ═══════════════════════════════════════════════════════════════════════════
// EXPORTS
// ═══════════════════════════════════════════════════════════════════════════

export {
  uploadCropImage,
  uploadSatelliteImage,
  uploadSoilReport,
  uploadWithProgress,
  deleteFile,
  listFiles,
  listCropImages,
  listSatelliteImages,
};
