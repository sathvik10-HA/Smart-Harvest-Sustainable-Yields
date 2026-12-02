import time
import json
import urllib.request
from typing import Optional, List, Dict
from fastapi import Request, Depends, Header
import jwt
from cryptography.x509 import load_pem_x509_certificate
from starlette.concurrency import run_in_threadpool

from app.core.exceptions import UnauthorizedException, ForbiddenException
from app.core.config import settings
from app.core.logging import logger

# ── Dev-mode mock tokens (only accepted when ALLOW_DEV_AUTH=true) ──
_DEV_TOKENS = {"mock_token", "dev_token", "test_token", "DEMO_FIREBASE_TOKEN"}

# ── Google Public Certificates Cache ──
_GOOGLE_CERTS_URL = "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com"
_cached_certs: Dict[str, str] = {}
_certs_expiry: float = 0.0


def _get_google_public_certs() -> Dict[str, str]:
    """
    Fetch and cache Google's public x509 certificates used to sign Firebase ID tokens.
    Cached in-memory to prevent redundant network calls on each request.
    """
    global _cached_certs, _certs_expiry
    now = time.time()
    if _cached_certs and now < _certs_expiry:
        return _cached_certs

    try:
        req = urllib.request.Request(_GOOGLE_CERTS_URL, headers={"User-Agent": "FastAPI-SmartHarvest-Auth"})
        with urllib.request.urlopen(req, timeout=8) as response:
            data = response.read().decode("utf-8")
            _cached_certs = json.loads(data)
            # Cache for 1 hour
            _certs_expiry = now + 3600
            return _cached_certs
    except Exception as e:
        logger.error(f"Failed to fetch Google public certs: {e}")
        if _cached_certs:
            return _cached_certs
        raise UnauthorizedException("Could not contact Google Auth servers to verify certificate.")


def _admin_sdk_usable() -> bool:
    """
    firebase-admin can verify an ID token only when the app was initialized with a
    service-account certificate. `app.credential is not None` is not the test:
    initialize_app() substitutes a lazily-resolved ApplicationDefault credential when
    no key was passed, and verify_id_token() then spends three 3-second probes of the
    Compute Engine metadata server (~12 seconds) before raising
    DefaultCredentialsError. Skip it in that case and use the public-cert path below,
    which caches certificates for an hour.
    """
    try:
        import firebase_admin
        from firebase_admin import credentials as fb_credentials
        if not firebase_admin._apps:
            return False
        app = firebase_admin.get_app()
        if not isinstance(app.credential, fb_credentials.Certificate):
            return False
        # And only when that key is for *this* project: a key from another project
        # would make verify_id_token reject valid tokens for the project the frontend
        # actually signs users into.
        return app.project_id == settings.FIREBASE_PROJECT_ID
    except Exception:
        return False


def _is_expired(token: str) -> bool:
    """
    True when the token's own `exp` claim is already in the past.

    The payload is read without signature verification, which is safe here for
    exactly one reason: the only verdict this can produce is a faster 401. A
    forged `exp` cannot grant access, because a token that is *not* expired
    still goes through full verification below.
    """
    try:
        claims = jwt.decode(token, options={"verify_signature": False, "verify_exp": False})
    except Exception:
        return False
    exp = claims.get("exp")
    return isinstance(exp, (int, float)) and exp <= time.time()


class UserToken:
    def __init__(self, uid: str, email: str, role: str = "FARMER", name: Optional[str] = None):
        self.uid = uid
        self.userId = uid
        self.email = email
        self.role = role
        self.name = name or (email.split("@")[0] if email else "Farmer User")

    def to_dict(self) -> dict:
        return {
            "uid": self.uid,
            "userId": self.userId,
            "email": self.email,
            "role": self.role,
            "name": self.name,
        }


def verify_firebase_token_payload(token: str) -> dict:
    """
    Verifies a Firebase ID token and returns the decoded payload.

    Supports:
    1. Firebase Admin SDK (when service account credentials are provided)
    2. Direct Google Public Certificate verification via PyJWT & Cryptography
       (securely validates real Firebase JWTs without requiring a server-side private key)
    3. Dev mock tokens (when settings.ALLOW_DEV_AUTH is True)
    """
    project_id = settings.FIREBASE_PROJECT_ID or "smart-harvest-4cba4"
    dev_allowed = settings.ALLOW_DEV_AUTH

    # Check dev mock tokens
    if token in _DEV_TOKENS:
        if dev_allowed:
            return {
                "uid": "dev_farmer_123",
                "sub": "dev_farmer_123",
                "email": "farmer@smartharvest.org",
                "role": "FARMER",
                "name": "Demo Farmer",
            }
        raise UnauthorizedException("Dev/mock tokens are not accepted in production mode.")

    # 0. Reject a stale token before spending any network time on it. Browsers
    #    happily keep an expired ID token for hours after Firebase minted it.
    if _is_expired(token):
        raise UnauthorizedException("Firebase ID token has expired. Please log in again.")

    # 1. Try Firebase Admin SDK first (only when it holds a real credential)
    try:
        from firebase_admin import auth as fb_auth
        if _admin_sdk_usable():
            return fb_auth.verify_id_token(token)
    except Exception as e:
        err_type = type(e).__name__
        if "ExpiredIdTokenError" in err_type:
            raise UnauthorizedException("Firebase ID token has expired. Please log in again.")
        if "InvalidIdTokenError" in err_type:
            raise UnauthorizedException("Invalid Firebase ID token.")
        # If it failed because DefaultCredentialsError, fall through to Google certs verification
        if "DefaultCredentialsError" not in err_type:
            logger.debug(f"firebase_admin verification fell through ({err_type}): {e}")

    # 2. Standalone verification using Google's public x509 certs & PyJWT
    #
    # The certificate fetch is separated from the signature check on purpose: the
    # only failure that may turn into a dev fallback is "Google's certificate
    # endpoint was unreachable". A token that is *rejected* after the certificates
    # were fetched is a definitive verdict, and falling back there would hand a
    # forged JWT full access to the dev user whenever ALLOW_DEV_AUTH is true.
    try:
        certs = _get_google_public_certs()
    except UnauthorizedException as fetch_error:
        if not dev_allowed:
            raise
        logger.warning(
            f"Google certificates unreachable ({fetch_error}); using dev fallback user "
            "because ALLOW_DEV_AUTH is enabled."
        )
        return {
            "uid": f"user_{token[:8]}",
            "email": "devuser@smartharvest.org",
            "role": "FARMER",
            "name": "Dev Farmer",
        }

    try:
        unverified_headers = jwt.get_unverified_header(token)
        kid = unverified_headers.get("kid")
        alg = unverified_headers.get("alg")

        if alg != "RS256":
            raise UnauthorizedException(f"Invalid token algorithm: expected RS256, got {alg}")

        if not kid or kid not in certs:
            raise UnauthorizedException("Invalid token: signing key ID (kid) not recognized by Google.")

        cert_pem = certs[kid].encode("utf-8")
        cert_obj = load_pem_x509_certificate(cert_pem)
        public_key = cert_obj.public_key()

        expected_issuer = f"https://securetoken.google.com/{project_id}"
        decoded = jwt.decode(
            token,
            public_key,
            algorithms=["RS256"],
            audience=project_id,
            issuer=expected_issuer,
            options={"verify_exp": True},
        )

        uid = decoded.get("sub")
        if not uid:
            raise UnauthorizedException("Invalid token: missing subject (user ID).")

        return decoded

    except jwt.ExpiredSignatureError:
        raise UnauthorizedException("Firebase ID token has expired. Please log in again.")
    except jwt.InvalidAudienceError:
        raise UnauthorizedException(f"Token audience mismatch. Expected project '{project_id}'.")
    except jwt.InvalidIssuerError:
        raise UnauthorizedException(f"Token issuer mismatch. Expected project '{project_id}'.")
    except jwt.InvalidTokenError as e:
        raise UnauthorizedException(f"Invalid Firebase ID token: {str(e)}")
    except UnauthorizedException:
        raise
    except Exception as e:
        raise UnauthorizedException(f"Authentication token verification failed: {str(e)}")


async def get_current_user(
    authorization: Optional[str] = Header(None)
) -> UserToken:
    """
    Extract and verify Firebase ID Token from HTTP Authorization Header:
    'Authorization: Bearer <firebase_id_token>'
    """
    dev_allowed = settings.ALLOW_DEV_AUTH

    # ── No Authorization header ──────────────────────────────────────
    if not authorization:
        if dev_allowed:
            logger.debug("No Authorization header — using dev fallback user.")
            return UserToken(uid="dev_farmer_123", email="farmer@smartharvest.org", role="FARMER", name="Demo Farmer")
        raise UnauthorizedException("Authorization header is required. Send 'Bearer <firebase_id_token>'.")

    # ── Header format check ──────────────────────────────────────────
    if not authorization.startswith("Bearer "):
        raise UnauthorizedException("Invalid authorization header format. Expected 'Bearer <token>'")

    token = authorization.split("Bearer ")[1].strip()
    if not token:
        raise UnauthorizedException("Empty bearer token.")

    # ── Verify Token ─────────────────────────────────────────────────
    # Certificate fetching is blocking (urllib + firebase-admin) and FastAPI
    # runs this dependency on the event loop. Left there, one slow auth call
    # freezes every concurrent request — the weather client's 10s connect
    # timeouts were firing while auth sat probing the metadata server.
    payload = await run_in_threadpool(verify_firebase_token_payload, token)
    uid = payload.get("uid") or payload.get("sub") or "unknown_user"
    email = payload.get("email", "")
    role = payload.get("role", "FARMER")
    name = payload.get("name") or payload.get("display_name", "")

    return UserToken(uid=uid, email=email, role=role, name=name)


def require_roles(allowed_roles: List[str]):
    async def role_checker(current_user: UserToken = Depends(get_current_user)):
        if current_user.role not in allowed_roles and current_user.role != "ADMIN":
            raise ForbiddenException(f"Role '{current_user.role}' is not authorized. Allowed: {allowed_roles}")
        return current_user
    return role_checker
