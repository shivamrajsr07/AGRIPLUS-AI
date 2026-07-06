from __future__ import annotations

from datetime import date, timedelta
from pathlib import Path
import math
import random

import pandas as pd


ROOT = Path(__file__).resolve().parents[3]
DATA_DIR = ROOT / "datasets"


def _series(days: int, base: float, wave: float, noise: float) -> list[dict]:
    today = date.today()
    rng = random.Random(42)
    return [
        {
            "date": (today - timedelta(days=days - i)).isoformat(),
            "value": round(base + math.sin(i / 6) * wave + rng.uniform(-noise, noise), 2),
        }
        for i in range(days)
    ]


def weather_forecast() -> list[dict]:
    today = date.today()
    rng = random.Random(11)
    return [
        {
            "date": (today + timedelta(days=i)).isoformat(),
            "temperature": round(27 + math.sin(i) * 2 + rng.uniform(-1, 1), 1),
            "humidity": round(68 + rng.uniform(-8, 12), 1),
            "rain_probability": round(max(8, min(92, 42 + math.sin(i / 2) * 30 + rng.uniform(-12, 12))), 1),
            "wind_kph": round(8 + rng.uniform(0, 14), 1),
        }
        for i in range(7)
    ]


def market_prices() -> list[dict]:
    crops = ["Tomato", "Wheat", "Rice", "Onion", "Potato"]
    markets = ["Azadpur Mandi", "Sonipat APMC", "Karnal Mandi", "Panipat Mandi"]
    rng = random.Random(21)
    rows = []
    for crop in crops:
        base = {"Tomato": 2200, "Wheat": 2450, "Rice": 3200, "Onion": 1800, "Potato": 1400}[crop]
        for market in markets:
            today = base + rng.randint(-160, 260)
            rows.append(
                {
                    "crop": crop,
                    "market": market,
                    "today": today,
                    "tomorrow": round(today * rng.uniform(0.98, 1.04)),
                    "next_week": round(today * rng.uniform(1.01, 1.12)),
                    "next_month": round(today * rng.uniform(0.96, 1.18)),
                    "distance_km": round(rng.uniform(8, 72), 1),
                }
            )
    return rows


def analytics() -> dict:
    return {
        "crop_health": _series(30, 82, 7, 3),
        "profit": _series(30, 18500, 2500, 900),
        "rain": _series(30, 38, 24, 10),
        "price": _series(30, 2260, 180, 80),
        "yield": _series(30, 31, 4, 1.4),
        "disease_frequency": [
            {"name": "Leaf Blight", "value": 34},
            {"name": "Powdery Mildew", "value": 22},
            {"name": "Rust", "value": 18},
            {"name": "Healthy", "value": 96},
            {"name": "Bacterial Spot", "value": 11},
        ],
    }


def dashboard() -> dict:
    weather = weather_forecast()
    markets = market_prices()
    best_market = max([m for m in markets if m["crop"] == "Tomato"], key=lambda x: x["today"])
    return {
        "farmer": {"name": "Asha Verma", "village": "Karnal, Haryana", "crop": "Tomato", "acreage": 4.8},
        "kpis": {
            "crop_health_score": 86,
            "disease_risk": 28,
            "temperature": weather[0]["temperature"],
            "expected_rain": weather[1]["rain_probability"],
            "market_price": best_market["today"],
            "profit_prediction": 48200,
        },
        "recommendation": (
            "Crop health is strong, but humidity raises fungal risk. Delay pesticide spraying until after "
            "tomorrow's rain window. Hold tomatoes for 2-3 days; nearby mandi prices show a likely 9-12% lift."
        ),
        "best_market": best_market,
        "charts": analytics(),
        "notifications": notifications(),
    }


def notifications() -> list[dict]:
    return [
        {"type": "Disease Alert", "severity": "medium", "message": "Leaf blight risk rising in high-humidity fields."},
        {"type": "Heavy Rain", "severity": "high", "message": "Rain probability exceeds 70% tomorrow afternoon."},
        {"type": "Price Increase", "severity": "positive", "message": "Tomato price expected to improve within 7 days."},
        {"type": "Low Soil Moisture", "severity": "low", "message": "North plot moisture is 22%; irrigate after rainfall check."},
    ]


def map_points() -> dict:
    return {
        "center": [29.6857, 76.9905],
        "fields": [
            {"name": "North Tomato Plot", "lat": 29.69, "lng": 76.99, "health": 86},
            {"name": "Canal Wheat Plot", "lat": 29.672, "lng": 76.974, "health": 79},
        ],
        "markets": [
            {"name": "Karnal Mandi", "lat": 29.694, "lng": 76.984, "price": 2360},
            {"name": "Panipat Mandi", "lat": 29.39, "lng": 76.97, "price": 2290},
        ],
        "alerts": [{"name": "Humidity Disease Cluster", "lat": 29.704, "lng": 77.008, "risk": 67}],
    }


def load_csv(name: str) -> pd.DataFrame:
    path = DATA_DIR / name
    if path.exists():
        return pd.read_csv(path)
    return pd.DataFrame()
