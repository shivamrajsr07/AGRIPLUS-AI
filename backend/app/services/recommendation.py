from __future__ import annotations


def recommendation() -> dict:
    return {
        "title": "Hold crop, delay spray, irrigate selectively",
        "confidence": 0.88,
        "actions": [
            "Do not spray pesticide today because rain probability is high tomorrow.",
            "Irrigate only the north plot for 25 minutes if soil moisture stays below 24%.",
            "Hold tomatoes for 2-3 days; expected mandi upside is 9-12%.",
            "Scout lower leaves tomorrow morning for early blight symptoms.",
        ],
        "expected_profit_increase_percent": 11.6,
        "explanation": "Weather risk, disease pressure, and market momentum are aligned toward waiting briefly before selling.",
    }
