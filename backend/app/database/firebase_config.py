import os
import json
import firebase_admin
from firebase_admin import credentials, firestore, auth
from fastapi import HTTPException, Security, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

from app.core.config import settings
from app.core.firebase import admin_sdk_has_credential

security = HTTPBearer(auto_error=False)

# Initialize Firebase Admin SDK
SERVICE_ACCOUNT_PATH = os.path.join(
    os.path.dirname(os.path.dirname(os.path.dirname(__file__))),
    "firebase_service_account.json"
)


def _key_matches_project(path: str) -> bool:
    """
    A service-account key can only reach the project that issued it. Loading a
    key for a different project makes every Firestore/Storage call 403 and makes
    verify_id_token check issuers for the wrong project, so refuse it here and
    fall back to project-id mode (token verification uses Google's published
    certificates; data access stays on the in-memory repositories).
    """
    try:
        with open(path, encoding="utf-8") as key_file:
            key_project = json.load(key_file).get("project_id")
    except (OSError, ValueError):
        return False
    return bool(key_project) and key_project == settings.FIREBASE_PROJECT_ID


# app.core.firebase (imported above) already resolved the credentials and called
# initialize_app(), including the wrong-project-key check. This block is the safety
# net for the case where that module was bypassed; it must not silently create an
# ADC-backed app, which is what initialize_app(options=...) does under the hood.
if not firebase_admin._apps:
    if os.path.exists(SERVICE_ACCOUNT_PATH) and _key_matches_project(SERVICE_ACCOUNT_PATH):
        cred = credentials.Certificate(SERVICE_ACCOUNT_PATH)
        firebase_admin.initialize_app(cred)
    else:
        # Dev environment: no usable key for this project. Project-id mode only.
        firebase_admin.initialize_app(options={"projectId": settings.FIREBASE_PROJECT_ID})

# firestore.client() needs a real service-account key; with an ADC placeholder it
# probes the metadata server for ~12s before failing, so check the credential type.
if admin_sdk_has_credential():
    try:
        db = firestore.client(app=firebase_admin.get_app())
    except Exception:
        db = None
else:
    db = None


def verify_firebase_token(credentials: HTTPAuthorizationCredentials = Security(security)):
    """Verifies Firebase ID token sent in HTTP Authorization header."""
    if not credentials:
        # For development / testing fallback if no token provided
        return {"uid": "DEMO_USER_123", "email": "demo.farmer@smartharvest.org"}

    token = credentials.credentials
    if token == "DEMO_FIREBASE_TOKEN":
        return {"uid": "DEMO_USER_123", "email": "demo.farmer@smartharvest.org"}

    try:
        from app.core.security import verify_firebase_token_payload
        decoded_token = verify_firebase_token_payload(token)
        return decoded_token
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Invalid or expired Firebase authentication token: {str(e)}"
        )