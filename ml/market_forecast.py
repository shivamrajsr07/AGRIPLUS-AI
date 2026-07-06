from __future__ import annotations

import pandas as pd
from sklearn.ensemble import RandomForestRegressor
from sklearn.model_selection import train_test_split


def train_market_model(csv_path: str) -> RandomForestRegressor:
    df = pd.read_csv(csv_path)
    df["day"] = pd.to_datetime(df["price_date"]).dt.dayofyear
    df["crop_code"] = df["crop"].astype("category").cat.codes
    df["market_code"] = df["market"].astype("category").cat.codes
    x = df[["day", "crop_code", "market_code"]]
    y = df["modal_price"]
    x_train, _, y_train, _ = train_test_split(x, y, test_size=0.2, random_state=42)
    model = RandomForestRegressor(n_estimators=80, random_state=42, n_jobs=-1)
    model.fit(x_train, y_train)
    return model
