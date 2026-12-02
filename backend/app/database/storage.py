import os
import uuid
from app.core.firebase import admin_sdk_has_credential, firebase_app
from app.core.logging import logger

# Anchored to the package, not to the process working directory: main.py mounts
# /static/uploads from backend/app/static/uploads, so a CWD-relative path writes
# scans somewhere the returned URL can never reach. Running uvicorn from the repo
# root used to drop files into ./app/static/uploads, and every saved scan
# thumbnail then 404'd in the browser.
LOCAL_UPLOADS_DIR = os.path.join(
    os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
    "static",
    "uploads",
)

async def upload_disease_image(user_id: str, farm_id: str, analysis_id: str, file_bytes: bytes, filename: str) -> str:
    """
    Upload image to Firebase Storage path: users/{userId}/farms/{farmId}/disease-images/{analysisId}.jpg
    If Firebase Storage is unconfigured, saves locally and returns local static URL.
    """
    ext = os.path.splitext(filename)[1].lower() or ".jpg"
    storage_path = f"users/{user_id}/farms/{farm_id}/disease-images/{analysis_id}{ext}"

    # storage.bucket() only works with a service-account key. Asking for it without
    # one makes google.auth probe Application Default Credentials for ~12s right here
    # inside the upload request, then fail anyway — so check the credential type and
    # fall through to local storage immediately.
    if admin_sdk_has_credential(firebase_app):
        try:
            from firebase_admin import storage
            bucket = storage.bucket(app=firebase_app)
            blob = bucket.blob(storage_path)
            blob.upload_from_string(file_bytes, content_type=f"image/{ext.strip('.')}")
            blob.make_public()
            return blob.public_url
        except Exception as e:
            logger.error(f"Firebase Storage upload failed: {e}. Falling back to local storage.")

    # Local fallback file saving
    upload_dir = os.path.join(LOCAL_UPLOADS_DIR, user_id, farm_id)
    os.makedirs(upload_dir, exist_ok=True)
    local_path = os.path.join(upload_dir, f"{analysis_id}{ext}")
    
    with open(local_path, "wb") as f:
        f.write(file_bytes)
        
    return f"/static/uploads/{user_id}/{farm_id}/{analysis_id}{ext}"
