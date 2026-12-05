import os
from typing import List, Union
from pydantic import AnyHttpUrl, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    APP_NAME: str = "Smart Harvest: Spectral Crop Guardianship"
    ENVIRONMENT: str = "development"
    DEBUG: bool = True
    PORT: int = 8000
    API_V1_STR: str = "/api/v1"

    # Firebase
    FIREBASE_PROJECT_ID: str = "smart-harvest-4cba4"
    FIREBASE_PRIVATE_KEY: str = ""
    FIREBASE_CLIENT_EMAIL: str = ""
    FIREBASE_STORAGE_BUCKET: str = "smart-harvest-4cba4.firebasestorage.app"

    # Relative paths resolve against the backend/ root (see core/firebase.py).
    # The key file must be found: an app initialized without a credential makes
    # every token verification probe the GCE metadata server for ~12s.
    FIREBASE_CREDENTIALS_PATH: str = "firebase_service_account.json"

    # External APIs
    OPENWEATHER_API_KEY: str = ""
    GOOGLE_MAPS_API_KEY: str = ""
    AGROMONITORING_API_KEY: str = ""

    # GEE Satellite
    GEE_API_KEY: str = ""
    GEE_PROJECT_ID: str = ""
    GEE_SERVICE_ACCOUNT: str = ""

    # Chatbot LLM — model routed through OpenRouter (or Anthropic/Gemini direct).
    # Keys come from the environment only; never hardcode them in source.
    CHAT_MODEL: str = "google/gemini-2.5-flash"
    OPENROUTER_API_KEY: str = ""
    ANTHROPIC_API_KEY: str = ""
    GEMINI_API_KEY: str = ""
    GEMINI_MODEL_NAME: str = "gemini-2.0-flash"

    # Authentication
    ALLOW_DEV_AUTH: bool = True

    # Sentinel-2 local processing
    SENTINEL_SAFE_DIR: str = "data/sentinel"
    SENTINEL_OUTPUT_DIR: str = "app/static/sentinel_output"

    # CORS
    ALLOWED_ORIGINS: Union[str, List[str]] = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:5000",
        "http://127.0.0.1:5000",
        "http://localhost:5500",
        "http://127.0.0.1:5500",
        "http://localhost:8000",
        "http://127.0.0.1:8000",
    ]

    @field_validator("ALLOWED_ORIGINS", mode="before")
    def assemble_cors_origins(cls, v: Union[str, List[str]]) -> List[str]:
        if isinstance(v, str) and not v.startswith("["):
            return [i.strip() for i in v.split(",") if i.strip()]
        elif isinstance(v, (list, str)):
            return v
        return ["*"]

    # AI Model
    MODEL_PATH: str = "app/ml/models/crop_disease_model"
    CONFIDENCE_THRESHOLD: float = 0.60
    IMAGE_SIZE: int = 224

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore"
    )


settings = Settings()
