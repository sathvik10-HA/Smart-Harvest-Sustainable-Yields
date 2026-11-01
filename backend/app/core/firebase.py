import os
from typing import Optional

import firebase_admin
from firebase_admin import credentials, firestore, storage

from app.core.config import settings
from app.core.logging import logger


# ============================================================
# FIREBASE GLOBAL OBJECTS
# ============================================================

firebase_app: Optional[firebase_admin.App] = None
db = None
bucket = None


# ============================================================
# INITIALIZE FIREBASE
# ============================================================

def init_firebase():
    """
    Initialize Firebase Admin SDK.

    Supports:
    1. Firebase service-account JSON file
    2. Environment-variable credentials
    3. Development/fallback mode
    """

    global firebase_app, db, bucket

    # --------------------------------------------------------
    # Prevent Firebase from being initialized multiple times
    # --------------------------------------------------------

    if firebase_admin._apps:
        firebase_app = firebase_admin.get_app()

        try:
            db = firestore.client(app=firebase_app)
            bucket = storage.bucket(app=firebase_app)
        except Exception as e:
            logger.warning(
                f"Firebase already initialized but Firestore/Storage "
                f"clients could not be created: {e}"
            )

        return firebase_app

    # --------------------------------------------------------
    # Firebase credential path
    # --------------------------------------------------------

    cred_path = settings.FIREBASE_CREDENTIALS_PATH

    if cred_path:
        if not os.path.isabs(cred_path):
            base_dir = os.path.dirname(
                os.path.dirname(
                    os.path.dirname(
                        os.path.abspath(__file__)
                    )
                )
            )

            cred_path = os.path.join(
                base_dir,
                cred_path,
            )

    try:

        # ====================================================
        # OPTION 1: SERVICE ACCOUNT JSON FILE
        # ====================================================

        if cred_path and os.path.exists(cred_path):

            cred = credentials.Certificate(cred_path)

            firebase_config = {
                "storageBucket": (
                    settings.FIREBASE_STORAGE_BUCKET
                    or f"{settings.FIREBASE_PROJECT_ID}.appspot.com"
                )
            }

            firebase_app = firebase_admin.initialize_app(
                cred,
                firebase_config,
            )

            logger.info(
                "Firebase Admin SDK initialized successfully "
                f"from service account: {cred_path}"
            )

        # ====================================================
        # OPTION 2: ENVIRONMENT VARIABLES
        # ====================================================

        elif (
            settings.FIREBASE_PRIVATE_KEY
            and settings.FIREBASE_CLIENT_EMAIL
            and settings.FIREBASE_PROJECT_ID
        ):

            private_key = settings.FIREBASE_PRIVATE_KEY

            # Convert escaped \n from .env into real newlines
            private_key = private_key.replace(
                "\\n",
                "\n",
            )

            cred_dict = {
                "type": "service_account",
                "project_id": settings.FIREBASE_PROJECT_ID,
                "private_key": private_key,
                "client_email": settings.FIREBASE_CLIENT_EMAIL,
                "token_uri": "https://oauth2.googleapis.com/token",
            }

            cred = credentials.Certificate(
                cred_dict
            )

            firebase_config = {
                "storageBucket": (
                    settings.FIREBASE_STORAGE_BUCKET
                    or f"{settings.FIREBASE_PROJECT_ID}.appspot.com"
                )
            }

            firebase_app = firebase_admin.initialize_app(
                cred,
                firebase_config,
            )

            logger.info(
                "Firebase Admin SDK initialized successfully "
                "from environment variables."
            )

        # ====================================================
        # OPTION 3: PROJECT ID MODE (ID TOKEN VERIFICATION)
        # ====================================================

        elif settings.FIREBASE_PROJECT_ID:

            firebase_config = {
                "projectId": settings.FIREBASE_PROJECT_ID,
                "storageBucket": (
                    settings.FIREBASE_STORAGE_BUCKET
                    or f"{settings.FIREBASE_PROJECT_ID}.firebasestorage.app"
                )
            }

            firebase_app = firebase_admin.initialize_app(
                options=firebase_config
            )

            logger.info(
                f"Firebase Admin SDK initialized with projectId: {settings.FIREBASE_PROJECT_ID}"
            )

        # ====================================================
        # OPTION 4: DEVELOPMENT / FALLBACK MODE
        # ====================================================

        else:

            logger.warning(
                "Firebase credentials are not configured. "
                "Running in development/fallback mode."
            )

            firebase_app = None
            db = None
            bucket = None

            return None

        # ====================================================
        # CREATE FIRESTORE CLIENT (if credentials available)
        # ====================================================

        if cred_path and os.path.exists(cred_path) or (settings.FIREBASE_PRIVATE_KEY and settings.FIREBASE_CLIENT_EMAIL):
            try:
                db = firestore.client(app=firebase_app)
                bucket = storage.bucket(app=firebase_app)
                logger.info("Firestore and Firebase Storage clients initialized successfully.")
            except Exception as e:
                logger.warning(f"Firestore/Storage client creation skipped: {e}")

    except Exception as e:

        logger.exception(
            f"Failed to initialize Firebase Admin SDK: {e}"
        )

        firebase_app = None
        db = None
        bucket = None

    return firebase_app


# ============================================================
# FIREBASE STATUS
# ============================================================

def is_firebase_available() -> bool:
    """
    Check whether Firebase is currently available.
    """

    return (
        firebase_app is not None
        and db is not None
    )


# ============================================================
# FIREBASE STORAGE STATUS
# ============================================================

def is_storage_available() -> bool:
    """
    Check whether Firebase Storage is available.
    """

    return bucket is not None


# ============================================================
# INITIALIZE ON APPLICATION START
# ============================================================

init_firebase()