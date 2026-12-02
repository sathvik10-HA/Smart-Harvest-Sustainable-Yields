import json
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
# CREDENTIAL CHECK
# ============================================================

def admin_sdk_has_credential(app: Optional[firebase_admin.App] = None) -> bool:
    """
    True only when the initialized app holds an explicit service-account key.

    `app.credential is not None` is *not* that test. `firebase_admin.initialize_app()`
    substitutes `credentials.ApplicationDefault()` whenever no credential is passed
    (firebase_admin/__init__.py:65), and ApplicationDefault resolves lazily. So an app
    initialized in projectId-only mode looks credentialed while having no key at all:
    the first `firestore.client()`, `storage.bucket()` or `auth.verify_id_token()` call
    on it walks Application Default Credentials and spends three 3-second probes of the
    Compute Engine metadata server (169.254.169.254, ~12s) before raising
    DefaultCredentialsError. Checking the credential *type* is what actually keeps
    startup, and every request behind it, off that stall.
    """
    try:
        if app is None:
            if not firebase_admin._apps:
                return False
            app = firebase_admin.get_app()
        return isinstance(getattr(app, "credential", None), credentials.Certificate)
    except Exception:
        return False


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

        # Another module (database/firebase_config.py) initialized the app at import
        # time. Only build the Firestore/Storage clients when that app holds a real
        # service-account key — otherwise the SDK resolves Application Default
        # Credentials and stalls ~12s probing the metadata server.
        if admin_sdk_has_credential(firebase_app):
            try:
                db = firestore.client(app=firebase_app)
                bucket = storage.bucket(app=firebase_app)
            except Exception as e:
                logger.warning(
                    f"Firebase already initialized but Firestore/Storage "
                    f"clients could not be created: {e}"
                )
        else:
            logger.info(
                "Firebase already initialized in client-auth mode; using the "
                "in-memory store and local uploads."
            )

        return firebase_app

    # --------------------------------------------------------
    # Firebase credential path
    # --------------------------------------------------------

    cred_path = settings.FIREBASE_CREDENTIALS_PATH

    # backend/ root — three dirname() hops up from app/core/firebase.py
    base_dir = os.path.dirname(
        os.path.dirname(
            os.path.dirname(os.path.abspath(__file__))
        )
    )

    if cred_path and not os.path.isabs(cred_path):
        cred_path = os.path.join(base_dir, cred_path)

    # ------------------------------------------------------------------
    # The service-account key has lived in two places over the history of
    # this project. Accept whichever one exists rather than silently
    # falling through to credential-less mode: an app with no credential
    # cannot fetch the token-signing certificates, so google.auth walks
    # Application Default Credentials instead and burns ~12 seconds of the
    # event loop probing the Compute Engine metadata server (169.254.169.254)
    # on every single authenticated request.
    # ------------------------------------------------------------------
    if not (cred_path and os.path.exists(cred_path)):
        for candidate in (
            os.path.join(base_dir, "firebase_service_account.json"),
            os.path.join(base_dir, "app", "database", "firebase_service_account.json"),
        ):
            if os.path.exists(candidate):
                cred_path = candidate
                logger.info(f"Found Firebase service-account key at {candidate}")
                break

    # ------------------------------------------------------------------
    # A service-account key can only reach its own project. The key sitting in
    # backend/ is issued for a different Firebase project than the one the
    # frontend authenticates against, and loading it anyway does real damage:
    # every Firestore/Storage call goes to the wrong project and 403s after a
    # wasted round trip (a /farms request took 2s instead of being served from
    # the in-memory store), and verify_id_token starts checking issuers for the
    # wrong project, rejecting valid tokens. Reject the mismatch loudly here and
    # let core/security.py verify against the configured project using Google's
    # published certificates, which needs no private key at all.
    # ------------------------------------------------------------------
    if cred_path and os.path.exists(cred_path):
        try:
            with open(cred_path, encoding="utf-8") as key_file:
                key_project = json.load(key_file).get("project_id")
        except (OSError, ValueError) as exc:
            logger.warning(f"Could not read the Firebase key at {cred_path}: {exc!r}")
            key_project = None

        if key_project and settings.FIREBASE_PROJECT_ID and key_project != settings.FIREBASE_PROJECT_ID:
            logger.warning(
                f"Ignoring {cred_path}: that key belongs to project "
                f"'{key_project}', but this app authenticates against "
                f"'{settings.FIREBASE_PROJECT_ID}'. Token verification will use "
                "Google's public certificates; drop a key for the matching "
                "project here to enable Firestore/Storage writes."
            )
            cred_path = None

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

        if admin_sdk_has_credential(firebase_app):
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