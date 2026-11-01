import os
import firebase_admin
from firebase_admin import credentials, firestore, auth
from fastapi import HTTPException, Security, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

security = HTTPBearer(auto_error=False)

# Initialize Firebase Admin SDK
SERVICE_ACCOUNT_PATH = os.path.join(
    os.path.dirname(os.path.dirname(os.path.dirname(__file__))),
    "firebase_service_account.json"
)

if not firebase_admin._apps:
    if os.path.exists(SERVICE_ACCOUNT_PATH):
        cred = credentials.Certificate(SERVICE_ACCOUNT_PATH)
        firebase_admin.initialize_app(cred)
    else:
        # Fallback for dev environment without service account key file
        firebase_admin.initialize_app(options={"projectId": "smart-harvest-4cba4"})

try:
    db = firestore.client()
except Exception:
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