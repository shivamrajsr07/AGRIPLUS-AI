from __future__ import annotations

from datetime import date, timedelta
from pathlib import Path
import random

import pandas as pd


ROOT = Path(__file__).resolve().parents[1]
DATASETS = ROOT / "datasets"
DATASETS.mkdir(exist_ok=True)


def write_csv(name: str, rows: list[dict]) -> None:
    pd.DataFrame(rows).to_csv(DATASETS / name, index=False)


def main() -> None:
    rng = random.Random(2026)
    farmers = []
    crops = []
    weather = []
    market_prices = []
    disease = []
    sensors = []
    predictions = []
    crop_names = ["Tomato", "Wheat", "Rice", "Onion", "Potato", "Mustard"]
    markets = ["Azadpur Mandi", "Karnal Mandi", "Panipat Mandi", "Sonipat APMC", "Rohtak Mandi"]
    today = date.today()

    for i in range(3000):
        farmer_id = f"F{i:05d}"
        farmers.append(
            {
                "farmer_id": farmer_id,
                "name": f"Farmer {i + 1}",
                "village": rng.choice(["Karnal", "Panipat", "Sonipat", "Rohtak", "Hisar"]),
                "lat": round(29.2 + rng.random() * 1.1, 6),
                "lng": round(76.5 + rng.random() * 1.0, 6),
            }
        )
        for j in range(2):
            crop_id = f"C{i:05d}_{j}"
            crop = rng.choice(crop_names)
            health = round(rng.uniform(54, 97), 2)
            crops.append(
                {
                    "crop_id": crop_id,
                    "farmer_id": farmer_id,
                    "crop": crop,
                    "acreage": round(rng.uniform(0.8, 9.5), 2),
                    "health_score": health,
                    "expected_yield": round(rng.uniform(18, 54), 2),
                }
            )
            predictions.append(
                {
                    "prediction_id": f"P{i:05d}_{j}",
                    "crop_id": crop_id,
                    "type": "profit",
                    "confidence": round(rng.uniform(0.72, 0.95), 2),
                    "recommendation": rng.choice(["Sell Today", "Hold", "Irrigate", "Delay Spray"]),
                }
            )
            if rng.random() < 0.36:
                disease.append(
                    {
                        "crop_id": crop_id,
                        "disease": rng.choice(["Leaf Blight", "Powdery Mildew", "Rust", "Bacterial Spot"]),
                        "severity": round(rng.uniform(0.12, 0.81), 2),
                        "detected_at": (today - timedelta(days=rng.randint(0, 160))).isoformat(),
                    }
                )

    for day in range(400):
        dt = today - timedelta(days=day)
        for region in ["Karnal", "Panipat", "Sonipat", "Rohtak", "Hisar"]:
            weather.append(
                {
                    "region": region,
                    "observed_at": dt.isoformat(),
                    "temperature": round(rng.uniform(17, 42), 1),
                    "humidity": round(rng.uniform(32, 92), 1),
                    "rain_probability": round(rng.uniform(2, 96), 1),
                    "wind_kph": round(rng.uniform(3, 28), 1),
                }
            )
        for market in markets:
            for crop in crop_names:
                base = {"Tomato": 2200, "Wheat": 2450, "Rice": 3200, "Onion": 1800, "Potato": 1400, "Mustard": 5300}[crop]
                market_prices.append(
                    {
                        "market": market,
                        "crop": crop,
                        "price_date": dt.isoformat(),
                        "modal_price": round(base + rng.uniform(-260, 360), 2),
                    }
                )

    for i in range(105000):
        sensors.append(
            {
                "sensor_id": f"S{i % 800:04d}",
                "crop_id": f"C{rng.randint(0, 2999):05d}_{rng.randint(0, 1)}",
                "captured_at": (today - timedelta(minutes=i * 5)).isoformat(),
                "soil_moisture": round(rng.uniform(12, 88), 2),
                "soil_ph": round(rng.uniform(5.3, 8.2), 2),
                "nitrogen": round(rng.uniform(16, 90), 2),
            }
        )

    write_csv("farmers.csv", farmers)
    write_csv("crop_data.csv", crops)
    write_csv("weather.csv", weather)
    write_csv("market_prices.csv", market_prices)
    write_csv("disease_history.csv", disease)
    write_csv("sensor_readings.csv", sensors)
    write_csv("predictions.csv", predictions)
    print(f"Generated {sum(len(x) for x in [farmers, crops, weather, market_prices, disease, sensors, predictions])} rows in {DATASETS}")


if __name__ == "__main__":
    main()
