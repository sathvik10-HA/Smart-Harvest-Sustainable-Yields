// ═══════════════════════════════════════════════════════════════════════════
// Smart Harvest — Firebase Authentication Module
// ═══════════════════════════════════════════════════════════════════════════
// Provides email/password, Google Sign-In, and Phone OTP authentication
// using the Firebase JS SDK modular API.
// ═══════════════════════════════════════════════════════════════════════════

import { auth } from "./firebase-config.js";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signInWithPhoneNumber,
  RecaptchaVerifier,
  signOut        as firebaseSignOut,
  onAuthStateChanged as firebaseOnAuthStateChanged,
  updateProfile,
  sendPasswordResetEmail,
  sendEmailVerification,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

// ── State ───────────────────────────────────────────────────────────────
let _currentUser      = null;
let _confirmationResult = null;    // For phone OTP flow
let _recaptchaVerifier  = null;

// ── Helpers ─────────────────────────────────────────────────────────────

/**
 * Get the current Firebase ID token (JWT) for API calls.
 * Returns empty string if no user is logged in.
 */
async function getIdToken(forceRefresh = false) {
  if (!auth || !auth.currentUser) return "";
  try {
    return await auth.currentUser.getIdToken(forceRefresh);
  } catch (err) {
    console.error("[Auth] Failed to get ID token:", err);
    return "";
  }
}

/**
 * Sanitize and validate email before sending to Firebase.
 */
function validateEmail(email) {
  if (!email || typeof email !== "string") return false;
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email.trim());
}

/**
 * Validate password strength.
 */
function validatePassword(password) {
  if (!password || typeof password !== "string") return false;
  return password.length >= 6;
}

/**
 * Validate phone number (E.164 format).
 */
function validatePhone(phone) {
  if (!phone || typeof phone !== "string") return false;
  const re = /^\+[1-9]\d{6,14}$/;
  return re.test(phone.trim());
}


// ═══════════════════════════════════════════════════════════════════════════
// EMAIL / PASSWORD AUTH
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Register a new user with email and password.
 * Optionally sets display name.
 */
async function signUpWithEmail(email, password, displayName = "") {
  if (!auth) throw new Error("Firebase Auth not initialized");
  if (!validateEmail(email)) throw new Error("Invalid email address");
  if (!validatePassword(password)) throw new Error("Password must be at least 6 characters");

  const userCredential = await createUserWithEmailAndPassword(auth, email.trim(), password);

  // Set display name if provided
  if (displayName && userCredential.user) {
    await updateProfile(userCredential.user, { displayName: displayName.trim() });
  }

  // Send email verification
  try {
    await sendEmailVerification(userCredential.user);
  } catch (_) {
    // Non-critical — verification email may fail silently
  }

  console.info("[Auth] User registered:", userCredential.user.email);
  return userCredential.user;
}

/**
 * Sign in with email and password.
 */
async function signInWithEmail(email, password) {
  if (!auth) throw new Error("Firebase Auth not initialized");
  if (!validateEmail(email)) throw new Error("Invalid email address");
  if (!validatePassword(password)) throw new Error("Password must be at least 6 characters");

  const userCredential = await signInWithEmailAndPassword(auth, email.trim(), password);
  console.info("[Auth] User signed in:", userCredential.user.email);
  return userCredential.user;
}

/**
 * Send password reset email.
 */
async function resetPassword(email) {
  if (!auth) throw new Error("Firebase Auth not initialized");
  if (!validateEmail(email)) throw new Error("Invalid email address");
  await sendPasswordResetEmail(auth, email.trim());
  console.info("[Auth] Password reset email sent to:", email);
}


// ═══════════════════════════════════════════════════════════════════════════
// GOOGLE SIGN-IN
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Sign in with Google via popup.
 */
async function signInWithGoogle() {
  if (!auth) throw new Error("Firebase Auth not initialized");
  const provider = new GoogleAuthProvider();
  provider.addScope("email");
  provider.addScope("profile");

  const result = await signInWithPopup(auth, provider);
  console.info("[Auth] Google sign-in successful:", result.user.email);
  return result.user;
}


// ═══════════════════════════════════════════════════════════════════════════
// PHONE / OTP AUTH
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Initialize reCAPTCHA verifier (must be called before phone sign-in).
 * @param {string} containerId — DOM element ID for invisible reCAPTCHA
 */
function initRecaptcha(containerId = "recaptcha-container") {
  if (!auth) return;
  if (_recaptchaVerifier) return _recaptchaVerifier;

  try {
    _recaptchaVerifier = new RecaptchaVerifier(auth, containerId, {
      size: "invisible",
      callback: () => {
        console.info("[Auth] reCAPTCHA verified");
      },
      "expired-callback": () => {
        console.warn("[Auth] reCAPTCHA expired — re-initializing");
        _recaptchaVerifier = null;
      }
    });
    return _recaptchaVerifier;
  } catch (err) {
    console.error("[Auth] reCAPTCHA init failed:", err);
    return null;
  }
}

/**
 * Send OTP to phone number.
 * Returns a confirmation result that must be used with verifyOTP().
 */
async function sendPhoneOTP(phoneNumber) {
  if (!auth) throw new Error("Firebase Auth not initialized");
  if (!validatePhone(phoneNumber)) throw new Error("Invalid phone number. Use E.164 format, e.g. +919876543210");

  const verifier = initRecaptcha();
  if (!verifier) throw new Error("reCAPTCHA initialization failed");

  _confirmationResult = await signInWithPhoneNumber(auth, phoneNumber.trim(), verifier);
  console.info("[Auth] OTP sent to:", phoneNumber);
  return _confirmationResult;
}

/**
 * Verify the OTP code entered by the user.
 */
async function verifyOTP(otpCode) {
  if (!_confirmationResult) throw new Error("No OTP session. Call sendPhoneOTP first.");
  if (!otpCode || otpCode.length < 4) throw new Error("Invalid OTP code");

  const result = await _confirmationResult.confirm(otpCode.trim());
  _confirmationResult = null;
  console.info("[Auth] Phone OTP verified:", result.user.phoneNumber);
  return result.user;
}


// ═══════════════════════════════════════════════════════════════════════════
// SIGN OUT
// ═══════════════════════════════════════════════════════════════════════════

async function logout() {
  if (!auth) return;
  await firebaseSignOut(auth);
  _currentUser = null;
  _confirmationResult = null;
  console.info("[Auth] User signed out");
}


// ═══════════════════════════════════════════════════════════════════════════
// AUTH STATE OBSERVER
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Listen for auth state changes. Callback receives (user) or (null).
 * Returns unsubscribe function.
 */
function onAuthStateChanged(callback) {
  if (!auth) {
    console.warn("[Auth] Firebase Auth not initialized — auth state listener not set");
    return () => {};
  }
  return firebaseOnAuthStateChanged(auth, (user) => {
    _currentUser = user;
    callback(user);
  });
}

/**
 * Get the currently signed-in user (synchronous snapshot).
 */
function getCurrentUser() {
  return auth ? auth.currentUser : null;
}


// ═══════════════════════════════════════════════════════════════════════════
// EXPORTS
// ═══════════════════════════════════════════════════════════════════════════

export {
  // Email/password
  signUpWithEmail,
  signInWithEmail,
  resetPassword,

  // Google
  signInWithGoogle,

  // Phone/OTP
  sendPhoneOTP,
  verifyOTP,
  initRecaptcha,

  // Session
  logout,
  getIdToken,
  getCurrentUser,
  onAuthStateChanged,

  // Validators
  validateEmail,
  validatePassword,
  validatePhone,
};
