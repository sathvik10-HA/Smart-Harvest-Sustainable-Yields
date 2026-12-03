"""
LLM-powered Farm Chatbot — "Ask Your Farm Anything"

Grounded in the field's real weather, soil, disease scan history, and NDVI
data. The reply chain is configuration-driven (keys live in backend/.env and
are never written into source):

1. OpenRouter (``OPENROUTER_API_KEY``/``ANTHROPIC_API_KEY`` + ``CHAT_MODEL``)
2. Google Gemini direct (``GEMINI_API_KEY``)
3. Rule-based advisor text (always available, offline)

Multilingual: the interface language is sent with every request and the model
is instructed to answer in it. Speech-to-text and text-to-speech run in the
browser (Web Speech API) so no extra backend service is required.
"""

import datetime
import logging
from typing import Literal, Optional, List

from fastapi import APIRouter, Depends
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

from app.core.config import settings
from app.core.security import get_current_user, UserToken

logger = logging.getLogger("smart_harvest.chatbot")

router = APIRouter(prefix="/chatbot", tags=["Farm Chatbot"])


# Language code → name, covering every locale the UI offers (all 22 scheduled
# Indian languages plus English). Unknown codes fall through to English.
LANGUAGE_NAMES = {
    "en": "English", "hi": "Hindi", "kn": "Kannada", "ta": "Tamil",
    "te": "Telugu", "ml": "Malayalam", "bn": "Bengali", "mr": "Marathi",
    "gu": "Gujarati", "pa": "Punjabi", "or": "Odia", "as": "Assamese",
    "ur": "Urdu", "ne": "Nepali", "mai": "Maithili", "dog": "Dogri",
    "doi": "Dogri", "kok": "Konkani", "sd": "Sindhi", "ks": "Kashmiri",
    "mni": "Manipuri (Meiteilon)", "brx": "Bodo", "sat": "Santali",
    "sa": "Sanskrit",
}


# ── Schemas ─────────────────────────────────────────────────────────────

class ChatMessage(BaseModel):
    role: Literal["user", "assistant"] = Field(..., description="'user' or 'assistant'")
    content: str = Field(..., description="Message text")


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=4000)
    farmId: Optional[str] = None
    history: List[ChatMessage] = Field(default_factory=list)
    language: str = Field("en", description="User's preferred language code")


# ── Context Gatherer ────────────────────────────────────────────────────

async def _gather_farm_context(farm_id: Optional[str], user_id: str) -> str:
    """Pull real weather, NDVI, soil and disease data to ground the chatbot."""
    context_parts: List[str] = []
    lat: Optional[float] = None
    lon: Optional[float] = None

    # Farm identity via the same service the API exposes (works with the
    # in-memory fallback store, not only against live Firestore).
    farm: dict = {}
    if farm_id:
        try:
            from app.services.farm_service import farm_service
            farm = await farm_service.get_farm_by_id(user_id, farm_id)
        except Exception as e:
            logger.debug(f"[Chatbot] Farm lookup failed: {e}")
    if farm:
        context_parts.append(
            f"Farm: {farm.get('farmName') or farm.get('name') or farm_id}, "
            f"Location: {farm.get('location', 'Unknown')}, "
            f"Crop: {farm.get('cropType') or farm.get('crop') or 'Mixed'}, "
            f"Stage: {farm.get('growthStage') or 'Unknown'}, "
            f"Area: {farm.get('area', 'Unknown')} acres"
        )
        lat, lon = farm.get("latitude"), farm.get("longitude")

    # Real current weather for the farm coordinates (Open-Meteo, key-free)
    try:
        if lat is not None and lon is not None:
            from app.weather.openmeteo_client import open_meteo_client
            report = await open_meteo_client.get_weather(float(lat), float(lon))
            cur = report.get("current", {})
            forecast = report.get("forecast", [])
            rain7 = sum((d.get("precipitationSum") or 0) for d in forecast)
            context_parts.append(
                f"Current weather: {cur.get('temperature')}°C, {cur.get('condition')}, "
                f"humidity {cur.get('humidity')}%, wind {cur.get('windSpeed')} km/h. "
                f"7-day forecast rainfall total: {round(rain7, 1)} mm."
            )
            if forecast:
                nxt = forecast[0]
                context_parts.append(
                    f"Tomorrow: max {nxt.get('temperatureMax')}°C / min {nxt.get('temperatureMin')}°C, "
                    f"{nxt.get('precipitationSum')} mm, {nxt.get('condition')}."
                )
    except Exception as e:
        logger.debug(f"[Chatbot] Weather context unavailable: {e}")

    # Derived soil telemetry (same advisories the sensors screen shows)
    try:
        if lat is not None and lon is not None:
            from app.services.iot_service import iot_service
            soil = await iot_service.get_latest_readings(float(lat), float(lon))
            context_parts.append(
                f"Soil: moisture {soil.get('soil_moisture_pct')}%, temp {soil.get('soil_temperature_c')}°C, "
                f"pH {soil.get('soil_ph')}, N {soil.get('soil_nitrogen_ppm')} ppm, "
                f"P {soil.get('soil_phosphorus_ppm')} ppm, K {soil.get('soil_potassium_ppm')} ppm."
            )
    except Exception as e:
        logger.debug(f"[Chatbot] Soil context unavailable: {e}")

    # Recent disease scans
    if farm_id:
        try:
            from app.database.repositories.analysis_repository import analysis_repo
            scans = await analysis_repo.get_user_disease_history(user_id, farm_id)
            if scans:
                lines = [
                    f"{s.get('disease') or s.get('predictedDisease') or 'Unknown'} "
                    f"(confidence {round(float(s.get('confidence') or 0) * 100)}%)"
                    for s in scans[-3:]
                ]
                context_parts.append(f"Recent disease scans: {'; '.join(lines)}")
        except Exception as e:
            logger.debug(f"[Chatbot] Disease history unavailable: {e}")

    # Latest NDVI from the unified satellite history store
    if farm_id:
        try:
            from app.database.repositories.analysis_repository import analysis_repo
            history = await analysis_repo.get_farm_satellite_history(farm_id)
            if history:
                latest = history[-1]
                context_parts.append(
                    f"Latest NDVI: mean={latest.get('meanNDVI', 'N/A')}, "
                    f"health={latest.get('status', 'N/A')}, "
                    f"date={latest.get('observationDate', 'N/A')}, "
                    f"source={latest.get('dataSource', 'unknown')}"
                )
        except Exception as e:
            logger.debug(f"[Chatbot] NDVI history unavailable: {e}")

    context_parts.append(
        f"Current date/time: {datetime.datetime.now().strftime('%Y-%m-%d %H:%M')}"
    )

    return "\n".join(context_parts) if len(context_parts) > 1 else "No specific farm data available."


# ── LLM calls ───────────────────────────────────────────────────────────

async def _call_openrouter(system_prompt: str, messages: list, user_msg: str) -> Optional[str]:
    """OpenAI-compatible chat via OpenRouter. Key may live in either env var."""
    import httpx

    key = settings.OPENROUTER_API_KEY
    if not key:
        return None

    contents = [{"role": m.get("role", "user"), "content": m.get("content", "")} for m in messages[-10:]]
    contents.append({"role": "user", "content": user_msg})

    try:
        async with httpx.AsyncClient(timeout=30) as client:
            resp = await client.post(
                "https://openrouter.ai/api/v1/chat/completions",
                headers={"Authorization": f"Bearer {key}"},
                json={
                    "model": settings.CHAT_MODEL,
                    "messages": [{"role": "system", "content": system_prompt}, *contents],
                    "max_tokens": 1024,
                    "temperature": 0.7,
                },
            )
            if resp.status_code == 200:
                choice = resp.json().get("choices", [{}])[0]
                text = choice.get("message", {}).get("content")
                if text:
                    return text
            logger.warning(f"[Chatbot] OpenRouter error {resp.status_code}: {resp.text[:200]}")
    except Exception as e:
        logger.warning(f"[Chatbot] OpenRouter call failed: {e}")
    return None


async def _call_gemini(system_prompt: str, messages: list, user_msg: str) -> Optional[str]:
    """Google Generative Language API with an API key from configuration."""
    import httpx

    key = settings.GEMINI_API_KEY
    if not key:
        return None

    contents = []
    for msg in messages[-10:]:  # Keep last 10 for context window
        contents.append({
            "role": "user" if msg.get("role") == "user" else "model",
            "parts": [{"text": msg.get("content", "")}]
        })
    contents.append({"role": "user", "parts": [{"text": user_msg}]})

    try:
        async with httpx.AsyncClient(timeout=30) as client:
            resp = await client.post(
                "https://generativelanguage.googleapis.com/v1beta/models/"
                f"{settings.GEMINI_MODEL_NAME or 'gemini-2.0-flash'}:generateContent?key={key}",
                json={
                    "contents": contents,
                    "systemInstruction": {"parts": [{"text": system_prompt}]},
                    "generationConfig": {"temperature": 0.7, "maxOutputTokens": 1024, "topP": 0.9},
                },
            )
            if resp.status_code == 200:
                candidates = resp.json().get("candidates", [])
                if candidates:
                    parts = candidates[0].get("content", {}).get("parts", [])
                    if parts:
                        return parts[0].get("text", "")
            logger.warning(f"[Chatbot] Gemini API error {resp.status_code}: {resp.text[:200]}")
    except Exception as e:
        logger.warning(f"[Chatbot] Gemini API call failed: {e}")
    return None


async def _call_anthropic(system_prompt: str, messages: list, user_msg: str) -> Optional[str]:
    """Anthropic Messages API fallback for deployments with a direct key."""
    import httpx

    key = settings.ANTHROPIC_API_KEY
    if not key:
        return None

    contents = [
        {"role": m.get("role", "user"), "content": m.get("content", "")}
        for m in messages[-10:]
    ]
    contents.append({"role": "user", "content": user_msg})

    try:
        async with httpx.AsyncClient(timeout=30) as client:
            resp = await client.post(
                "https://api.anthropic.com/v1/messages",
                headers={
                    "x-api-key": key,
                    "anthropic-version": "2023-06-01",
                    "content-type": "application/json",
                },
                json={
                    "model": "claude-3-5-haiku-latest",
                    "max_tokens": 1024,
                    "temperature": 0.7,
                    "system": system_prompt,
                    "messages": contents,
                },
            )
            if resp.status_code == 200:
                blocks = resp.json().get("content", [])
                text = "".join(
                    block.get("text", "")
                    for block in blocks
                    if block.get("type") == "text"
                ).strip()
                if text:
                    return text
            logger.warning(f"[Chatbot] Anthropic API error {resp.status_code}: {resp.text[:200]}")
    except Exception as e:
        logger.warning(f"[Chatbot] Anthropic API call failed: {e}")
    return None


async def _call_llm(system_prompt: str, messages: list, user_msg: str) -> tuple[str, str]:
    """Try each configured provider in order; return (reply, provider)."""
    reply = await _call_openrouter(system_prompt, messages, user_msg)
    if reply:
        return reply, f"openrouter:{settings.CHAT_MODEL}"
    reply = await _call_anthropic(system_prompt, messages, user_msg)
    if reply:
        return reply, "anthropic:claude-3-5-haiku-latest"
    reply = await _call_gemini(system_prompt, messages, user_msg)
    if reply:
        return reply, "gemini"
    return _rule_based_response(user_msg), "rule-based"


def _rule_based_response(message: str) -> str:
    """Fallback when no LLM provider is configured (or the call failed)."""
    msg = message.lower()

    if any(w in msg for w in ["rain", "weather", "forecast", "temperature"]):
        return ("🌦️ Check the Weather screen for the live Open-Meteo forecast for your field. "
                "General rule: if more than 15 mm is forecast within 48 hours, postpone irrigation "
                "and any foliar spraying, and clear drainage channels first.")

    if any(w in msg for w in ["water", "irrigat", "moisture"]):
        return ("💧 The Live Sensors screen shows modeled soil moisture for your field. "
                "Below 30% — irrigate; 30–45% — light evening irrigation; above 45% — hold. "
                "Cut the next cycle in half if measurable rain arrives.")

    if any(w in msg for w in ["pest", "insect", "bug", "worm"]):
        return ("🐛 With rising humidity, scout leaf undersides for aphids and damage twice a week. "
                "If spotted, apply neem oil (3%) as a preventive measure and check sticky traps weekly. "
                "Run a leaf scan on the Disease screen for a diagnosed recommendation.")

    if any(w in msg for w in ["ndvi", "satellite", "health", "crop status"]):
        return ("🛰️ Run 'Analyze NDVI' on the Field Diagnostics screen for the latest Sentinel-2 "
                "read of your parcel. Values above 0.6 mean dense healthy canopy; below 0.3 needs "
                "an on-ground inspection of the flagged zone.")

    if any(w in msg for w in ["fertiliz", "nutrient", "npk", "nitrogen"]):
        return ("🌱 Split nitrogen into three doses — basal, tillering/vegetative, and "
                "panicle/flowering — and water immediately after top dressing. The AI Recommendations "
                "screen computes crop- and stage-specific rates from your field data.")

    if any(w in msg for w in ["harvest", "yield", "when to harvest"]):
        return ("🌾 Open the Season & Yield screen: it compares this season's NDVI with last year's "
                "and produces a yield estimate with confidence. Monitor grain/produce moisture toward "
                "the expected harvest date stored on the farm record.")

    return ("🌱 I'm your Smart Harvest farm advisor! I can help with:\n"
            "• 🌦️ Weather forecasts & alerts\n"
            "• 💧 Irrigation scheduling\n"
            "• 🐛 Pest & disease management\n"
            "• 🛰️ Satellite crop health analysis\n"
            "• 🌾 Harvest timing & yield predictions\n"
            "• 🧪 Fertilizer recommendations\n\n"
            "What would you like to know about your farm?")


# ── Endpoints ───────────────────────────────────────────────────────────

@router.post("/ask", summary="Ask the farm chatbot a question")
async def ask_chatbot(
    req: ChatRequest,
    current_user: UserToken = Depends(get_current_user),
):
    """
    LLM-grounded chatbot that answers farming questions
    using the field's real data context.
    """
    # Gather farm context
    context = await _gather_farm_context(req.farmId, current_user.uid)

    lang_name = LANGUAGE_NAMES.get(req.language, "English")

    system_prompt = f"""You are Smart Harvest Farm Advisor — an expert agricultural AI assistant for Indian farmers.

FARM CONTEXT (use this real data to ground your answers):
{context}

INSTRUCTIONS:
- Respond in {lang_name} language
- Be concise, practical, and actionable
- Use farming terminology appropriate for the region
- Include specific quantities, timings, and dosages when relevant
- Add emoji for readability (🌱💧🌦️🐛🛰️)
- If uncertain, say so and suggest consulting a local KVK or agricultural extension officer
- Keep responses under 200 words unless the question needs detail
- Reference the actual farm data above when relevant"""

    # Build message history (roles preserved as sent by the client)
    history = [{"role": m.role, "content": m.content} for m in req.history]

    # Call the configured LLM chain
    response, provider = await _call_llm(system_prompt, history, req.message)

    return JSONResponse(content={
        "success": True,
        "data": {
            "reply": response,
            "farmId": req.farmId,
            "timestamp": datetime.datetime.now(datetime.timezone.utc).isoformat(),
            "model": provider,
            "language": req.language,
            "grounded": bool(context and "No specific farm data" not in context),
        }
    })
