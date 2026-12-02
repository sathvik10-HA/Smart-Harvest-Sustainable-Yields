import asyncio
import httpx
import datetime
import time
from typing import Any, Dict, List
from app.core.logging import logger

# ── Open-Meteo API Endpoints (FREE, NO API KEY NEEDED) ──
GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search"
FORECAST_URL = "https://api.open-meteo.com/v1/forecast"

# ── Upstream call hygiene ──
# The dashboard, the top-bar pill, the sensors screen and the weather screen all
# ask for the same coordinates within the same second, and every one of those
# requests used to open its own TLS connection to api.open-meteo.com — a third
# party that transiently refuses. Coalescing concurrent duplicates and serving a
# short-lived cache turns four upstream calls into one. On a 7-day forecast a
# five-minute window is far inside the data's own resolution, and the report
# still carries the timestamp of when it was really fetched.
_FORECAST_TTL_SECONDS = 300
_forecast_cache: Dict[tuple, tuple] = {}          # key -> (expires_at, report)
_forecast_pending: Dict[tuple, "asyncio.Task"] = {}  # key -> in-flight fetch

# ── WMO Weather Interpretation Code Table ──
WMO_CODES: Dict[int, Dict[str, str]] = {
    0:  {"description": "Clear sky",               "icon": "☀️"},
    1:  {"description": "Mainly clear",             "icon": "🌤️"},
    2:  {"description": "Partly cloudy",            "icon": "⛅"},
    3:  {"description": "Overcast",                 "icon": "☁️"},
    45: {"description": "Fog",                      "icon": "🌫️"},
    48: {"description": "Depositing rime fog",      "icon": "🌫️"},
    51: {"description": "Light drizzle",            "icon": "🌦️"},
    53: {"description": "Moderate drizzle",         "icon": "🌦️"},
    55: {"description": "Dense drizzle",            "icon": "🌧️"},
    56: {"description": "Light freezing drizzle",   "icon": "🌧️"},
    57: {"description": "Dense freezing drizzle",   "icon": "🌧️"},
    61: {"description": "Slight rain",              "icon": "🌧️"},
    63: {"description": "Moderate rain",            "icon": "🌧️"},
    65: {"description": "Heavy rain",               "icon": "🌧️"},
    66: {"description": "Light freezing rain",      "icon": "🌧️"},
    67: {"description": "Heavy freezing rain",      "icon": "🌧️"},
    71: {"description": "Slight snowfall",          "icon": "🌨️"},
    73: {"description": "Moderate snowfall",        "icon": "🌨️"},
    75: {"description": "Heavy snowfall",           "icon": "❄️"},
    77: {"description": "Snow grains",              "icon": "❄️"},
    80: {"description": "Slight rain showers",      "icon": "🌦️"},
    81: {"description": "Moderate rain showers",    "icon": "🌧️"},
    82: {"description": "Violent rain showers",     "icon": "⛈️"},
    85: {"description": "Slight snow showers",      "icon": "🌨️"},
    86: {"description": "Heavy snow showers",       "icon": "🌨️"},
    95: {"description": "Thunderstorm",             "icon": "⛈️"},
    96: {"description": "Thunderstorm with slight hail", "icon": "⛈️"},
    99: {"description": "Thunderstorm with heavy hail",  "icon": "⛈️"},
}


def _decode_weather_code(code: int) -> Dict[str, str]:
    """Map WMO weather code to human-readable description and emoji icon."""
    return WMO_CODES.get(code, {"description": "Unknown", "icon": "❓"})


class OpenMeteoClient:
    """
    Weather client using the Open-Meteo API.
    Free, no API key required.
    Provides geocoding, current conditions, and 7-day daily forecasts.
    """

    async def geocode(self, location_name: str) -> Dict[str, Any]:
        """
        Geocode a location name to lat/lon using Open-Meteo Geocoding API.
        Returns the first (best) match with name, latitude, longitude, country.
        Raises ValueError if no results found.
        """
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                resp = await client.get(
                    GEOCODING_URL,
                    params={"name": location_name, "count": 5, "language": "en", "format": "json"}
                )
                if resp.status_code != 200:
                    raise ConnectionError(f"Geocoding API returned status {resp.status_code}")
                
                data = resp.json()
                results = data.get("results")
                if not results:
                    raise ValueError(f"Location '{location_name}' not found. Please try a different name.")
                
                best = results[0]
                return {
                    "name": best.get("name", location_name),
                    "latitude": best["latitude"],
                    "longitude": best["longitude"],
                    "country": best.get("country", ""),
                    "admin1": best.get("admin1", ""),
                    "timezone": best.get("timezone", "auto"),
                }
        except httpx.RequestError as e:
            reason = repr(e) or type(e).__name__
            logger.error(f"Geocoding network error for '{location_name}': {reason}")
            raise ConnectionError(f"Network error during geocoding: {reason}")

    async def get_weather(self, lat: float, lon: float, location_name: str = "") -> Dict[str, Any]:
        """
        Current conditions + 7-day forecast for a coordinate.

        Concurrent callers asking for the same coordinates share one upstream
        request, and the result is reused for _FORECAST_TTL_SECONDS.
        """
        key = (round(lat, 4), round(lon, 4))

        cached = _forecast_cache.get(key)
        if cached is not None and time.monotonic() < cached[0]:
            expires_in = int(cached[0] - time.monotonic())
            logger.debug(f"[OpenMeteo] serving cached forecast for {key} ({expires_in}s left)")
            # The cached report carries whoever populated it; keep the caller's
            # own place label so each screen still names the location it asked for.
            return {**cached[1], "location": location_name or cached[1].get("location", "")}

        pending = _forecast_pending.get(key)
        if pending is not None:
            return await pending

        task = asyncio.create_task(self._fetch_report(lat, lon, location_name, key))
        _forecast_pending[key] = task
        try:
            return await task
        finally:
            _forecast_pending.pop(key, None)

    async def _fetch_report(self, lat: float, lon: float, location_name: str, key: tuple) -> Dict[str, Any]:
        report = await self._build_report(lat, lon, location_name)
        _forecast_cache[key] = (time.monotonic() + _FORECAST_TTL_SECONDS, report)
        return report

    async def _build_report(self, lat: float, lon: float, location_name: str = "") -> Dict[str, Any]:
        """
        Fetch current weather + 7-day daily forecast from Open-Meteo.
        Returns a structured dict with current conditions and daily outlook.
        """
        params = {
            "latitude": lat,
            "longitude": lon,
            "current": "temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code",
            "daily": "temperature_2m_max,temperature_2m_min,precipitation_sum,weather_code",
            "timezone": "auto",
        }

        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                resp = await client.get(FORECAST_URL, params=params)
                if resp.status_code != 200:
                    raise ConnectionError(f"Forecast API returned status {resp.status_code}")
                
                data = resp.json()
        except httpx.RequestError as e:
            # httpx's timeout exceptions have an empty str(); without repr() the
            # log read "Open-Meteo forecast network error: " with no reason and
            # the 502 surfaced to the farmer as a blank message.
            reason = repr(e) or type(e).__name__
            logger.error(f"Open-Meteo forecast network error: {reason}")
            raise ConnectionError(f"Network error fetching forecast: {reason}")

        # ── Parse current conditions ──
        current_data = data.get("current", {})
        current_code = current_data.get("weather_code", 0)
        weather_info = _decode_weather_code(current_code)

        current = {
            "temperature": current_data.get("temperature_2m", 0),
            "humidity": current_data.get("relative_humidity_2m", 0),
            "windSpeed": current_data.get("wind_speed_10m", 0),
            "weatherCode": current_code,
            "condition": weather_info["description"],
            "icon": weather_info["icon"],
            "time": current_data.get("time", ""),
        }

        # ── Parse 7-day daily forecast ──
        daily_data = data.get("daily", {})
        dates = daily_data.get("time", [])
        maxes = daily_data.get("temperature_2m_max", [])
        mins = daily_data.get("temperature_2m_min", [])
        precip = daily_data.get("precipitation_sum", [])
        codes = daily_data.get("weather_code", [])

        forecast: List[Dict[str, Any]] = []
        for i in range(len(dates)):
            day_code = codes[i] if i < len(codes) else 0
            day_info = _decode_weather_code(day_code)
            forecast.append({
                "date": dates[i],
                "temperatureMax": maxes[i] if i < len(maxes) else None,
                "temperatureMin": mins[i] if i < len(mins) else None,
                "precipitationSum": precip[i] if i < len(precip) else 0,
                "weatherCode": day_code,
                "condition": day_info["description"],
                "icon": day_info["icon"],
            })

        # ── Compose farming alerts ──
        alerts = self._generate_farm_alerts(current, forecast)

        return {
            "location": location_name or f"({lat:.4f}, {lon:.4f})",
            "latitude": lat,
            "longitude": lon,
            "timezone": data.get("timezone", ""),
            "current": current,
            "forecast": forecast,
            "alerts": alerts,
            "timestamp": datetime.datetime.now(datetime.UTC).isoformat(),
        }

    async def get_weather_by_location(self, location_name: str) -> Dict[str, Any]:
        """
        Combined geocoding + weather fetch in one call.
        Takes a location name string, returns full weather data.
        """
        geo = await self.geocode(location_name)
        display_name = geo["name"]
        if geo.get("admin1"):
            display_name += f", {geo['admin1']}"
        if geo.get("country"):
            display_name += f", {geo['country']}"
        
        return await self.get_weather(geo["latitude"], geo["longitude"], display_name)

    def _generate_farm_alerts(self, current: Dict, forecast: List[Dict]) -> List[Dict[str, str]]:
        """Generate agriculture-relevant weather alerts."""
        alerts = []
        temp = current.get("temperature", 25)
        humidity = current.get("humidity", 60)
        wind = current.get("windSpeed", 10)
        condition = current.get("condition", "").lower()

        if temp >= 38:
            alerts.append({
                "type": "HIGH_TEMPERATURE",
                "severity": "danger",
                "message": f"Extreme heat ({temp}°C). Increase irrigation to prevent crop heat stress."
            })
        elif temp >= 35:
            alerts.append({
                "type": "WARM_TEMPERATURE",
                "severity": "warning",
                "message": f"High temperature ({temp}°C). Monitor crops for wilting."
            })

        if wind >= 30:
            alerts.append({
                "type": "STRONG_WIND",
                "severity": "warning",
                "message": f"Strong winds ({wind} km/h). Avoid pesticide spraying today."
            })

        if "rain" in condition or "thunderstorm" in condition or "drizzle" in condition:
            alerts.append({
                "type": "RAINFALL",
                "severity": "info",
                "message": "Rainfall detected. Postpone irrigation to avoid waterlogging."
            })

        if humidity >= 85:
            alerts.append({
                "type": "HIGH_HUMIDITY",
                "severity": "warning",
                "message": f"Very high humidity ({humidity}%). Favorable for fungal disease — scout crops."
            })

        # Check tomorrow's forecast for heavy rain
        if len(forecast) >= 2:
            tomorrow_precip = forecast[1].get("precipitationSum", 0) or 0
            if tomorrow_precip > 10:
                alerts.append({
                    "type": "HEAVY_RAIN_TOMORROW",
                    "severity": "warning",
                    "message": f"Heavy rainfall ({tomorrow_precip}mm) expected tomorrow. Secure field drainage."
                })

        return alerts


open_meteo_client = OpenMeteoClient()
