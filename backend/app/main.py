from __future__ import annotations

from fastapi import FastAPI, File, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from app.models.schemas import BenchmarkResult, DiseasePrediction
from app.services import benchmark as benchmark_service
from app.services import data, disease, recommendation as recommendation_service

app = FastAPI(title="AgriPulse AI API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health() -> dict:
    return {"status": "ok", "service": "agripulse-ai"}


@app.get("/dashboard")
def dashboard() -> dict:
    return data.dashboard()


@app.get("/weather")
def weather() -> dict:
    forecast = data.weather_forecast()
    return {
        "current": forecast[0],
        "forecast": forecast,
        "recommendation": "Delay irrigation today; rainfall probability increases tomorrow.",
    }


@app.get("/market")
def market() -> dict:
    prices = data.market_prices()
    tomato = [p for p in prices if p["crop"] == "Tomato"]
    best = max(tomato, key=lambda p: p["today"])
    return {
        "prices": prices,
        "best_market": best,
        "recommendation": "Hold tomatoes for 2-3 days unless cash flow requires immediate sale.",
        "expected_profit": 48200,
    }


@app.post("/predict-disease", response_model=DiseasePrediction)
async def predict_disease(file: UploadFile = File(...)) -> dict:
    content = await file.read()
    return disease.predict_image(content)


@app.get("/recommendation")
def recommendation() -> dict:
    return recommendation_service.recommendation()


@app.get("/benchmark", response_model=BenchmarkResult)
def benchmark(rows: int = Query(default=250_000, ge=10_000, le=5_000_000)) -> dict:
    return benchmark_service.run_benchmark(rows)


@app.get("/analytics")
def analytics() -> dict:
    return data.analytics()


@app.get("/notifications")
def notifications() -> dict:
    return {"items": data.notifications()}


@app.get("/map")
def farm_map() -> dict:
    return data.map_points()
