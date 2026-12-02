import os
import datetime
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

from app.core.config import settings
from app.core.logging import logger
from app.core.exceptions import APIException, custom_api_exception_handler, global_exception_handler
from app.api.routes import (
    auth,
    users,
    farms,
    crops,
    disease,
    satellite,
    weather,
    recommendations,
    reports,
    notifications,
    health,
    iot,
    sentinel_routes,
    gee_routes,
    chatbot,
    yield_routes,
)

app = FastAPI(
    title=settings.APP_NAME,
    description="Software-Only Precision Agriculture Intelligence Layer with AI, Satellite NDVI & Weather Services",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json"
)

# Exception handlers
app.add_exception_handler(APIException, custom_api_exception_handler)
app.add_exception_handler(Exception, global_exception_handler)

# CORS Configuration — allow all common local dev ports so any frontend
# server (Live Server, Vite, http-server, VS Code, etc.) can reach the backend.
_base_origins = settings.ALLOWED_ORIGINS
if isinstance(_base_origins, str):
    _base_origins = [_base_origins]

_extra_origins = [
    "http://localhost:8080",
    "http://127.0.0.1:8080",
    "http://localhost:4200",
    "http://127.0.0.1:4200",
    "http://localhost:3001",
    "http://127.0.0.1:3001",
    "http://localhost:4000",
    "http://127.0.0.1:4000",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:8001",
    "http://127.0.0.1:8001",
    # Next.js app (web-app/) dev server
    "http://localhost:5500",
    "http://127.0.0.1:5500",
    # Next.js app (web-app/) production server
    "http://localhost:5600",
    "http://127.0.0.1:5600",
]

origins = list(set(_base_origins + _extra_origins))

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Static file server for local uploads fallback
uploads_dir = os.path.join(os.path.dirname(__file__), "static", "uploads")
os.makedirs(uploads_dir, exist_ok=True)
app.mount("/static/uploads", StaticFiles(directory=uploads_dir), name="uploads")

# Register API Routers under /api/v1
api_prefix = settings.API_V1_STR

app.include_router(health.router, prefix=api_prefix)
app.include_router(auth.router, prefix=api_prefix)
app.include_router(users.router, prefix=api_prefix)
app.include_router(farms.router, prefix=api_prefix)
app.include_router(farms.router)  # Also available directly at /farms/boundary
app.include_router(crops.router, prefix=api_prefix)
app.include_router(disease.router, prefix=api_prefix)
app.include_router(satellite.router, prefix=api_prefix)
app.include_router(weather.router, prefix=api_prefix)
app.include_router(recommendations.router, prefix=api_prefix)
app.include_router(reports.router, prefix=api_prefix)
app.include_router(notifications.router, prefix=api_prefix)
app.include_router(iot.router, prefix=api_prefix)
app.include_router(sentinel_routes.router, prefix=api_prefix)
app.include_router(gee_routes.router, prefix=api_prefix)
app.include_router(chatbot.router, prefix=api_prefix)
app.include_router(yield_routes.router, prefix=api_prefix)

# Static file server for Sentinel-2 NDVI outputs
sentinel_output_dir = os.path.join(os.path.dirname(__file__), "static", "sentinel_output")
os.makedirs(sentinel_output_dir, exist_ok=True)
app.mount("/static/sentinel_output", StaticFiles(directory=sentinel_output_dir), name="sentinel_output")

@app.get("/favicon.ico", include_in_schema=False)
async def favicon():
    """Serve favicon.ico from the project root to avoid 404s."""
    favicon_path = os.path.join(os.path.dirname(__file__), "..", "..", "favicon.ico")
    if os.path.isfile(favicon_path):
        return FileResponse(favicon_path, media_type="image/x-icon")
    # Fallback: return a tiny 1x1 transparent ICO so the browser stops asking
    return FileResponse(
        favicon_path if os.path.isfile(favicon_path) else os.devnull,
        status_code=204,
    )


@app.get("/")
def read_root():
    return {
        "success": True,
        "name": settings.APP_NAME,
        "status": "Online",
        "timestamp": datetime.datetime.now(datetime.timezone.utc).isoformat(),
        "documentation": "/docs"
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=settings.PORT, reload=settings.DEBUG)