from __future__ import annotations


def recommend(weather_rain: float, disease_risk: float, market_upside: float) -> str:
    actions = []
    if weather_rain > 60:
        actions.append("Delay irrigation and avoid pesticide spraying before rain.")
    if disease_risk > 45:
        actions.append("Scout leaves and prepare targeted treatment after dry weather.")
    if market_upside > 5:
        actions.append("Hold produce briefly for better mandi price.")
    if not actions:
        actions.append("Maintain current irrigation and sell based on cash-flow needs.")
    return " ".join(actions)
