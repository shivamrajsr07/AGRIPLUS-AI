from __future__ import annotations

from hashlib import sha256


DISEASES = [
    {
        "name": "Early Blight",
        "treatment": "Apply copper-based fungicide, remove infected leaves, improve airflow.",
        "recommendation": "Spray after the next dry 8-hour window and monitor lower leaves for 72 hours.",
    },
    {
        "name": "Powdery Mildew",
        "treatment": "Use sulfur spray, avoid overhead irrigation, isolate infected plants.",
        "recommendation": "Avoid evening irrigation and repeat scouting in two days.",
    },
    {
        "name": "Healthy Crop",
        "treatment": "No treatment required. Continue balanced irrigation and nutrient checks.",
        "recommendation": "Maintain current schedule; disease probability is low.",
    },
    {
        "name": "Bacterial Spot",
        "treatment": "Remove affected leaves and apply labeled bactericide if spread continues.",
        "recommendation": "Do not spray before rainfall; sanitize tools between plots.",
    },
]


def predict_image(content: bytes) -> dict:
    digest = int(sha256(content or b"agripulse").hexdigest()[:8], 16)
    item = DISEASES[digest % len(DISEASES)]
    confidence = 72 + digest % 24
    loss = 0 if item["name"] == "Healthy Crop" else 8 + digest % 23
    if loss < 10:
        severity = "Low"
    elif loss < 22:
        severity = "Moderate"
    else:
        severity = "High"
    return {
        "disease_name": item["name"],
        "confidence": round(confidence / 100, 2),
        "severity": severity,
        "treatment": item["treatment"],
        "estimated_loss_percent": float(loss),
        "recommendation": item["recommendation"],
    }
