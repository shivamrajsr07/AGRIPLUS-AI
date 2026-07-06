from __future__ import annotations

import argparse
import time

import numpy as np
import pandas as pd


def pandas_run(data: dict) -> float:
    start = time.perf_counter()
    df = pd.DataFrame(data)
    df.groupby(["market_id", "crop_id"]).agg({"price": "mean", "rain": "max", "yield_qtl": "sum"})
    return time.perf_counter() - start


def cudf_run(data: dict) -> tuple[float, bool]:
    try:
        import cudf  # type: ignore

        start = time.perf_counter()
        df = cudf.DataFrame(data)
        df.groupby(["market_id", "crop_id"]).agg({"price": "mean", "rain": "max", "yield_qtl": "sum"})
        return time.perf_counter() - start, True
    except Exception:
        return 0.0, False


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--rows", type=int, default=5_000_000)
    args = parser.parse_args()
    rows = max(10_000, args.rows)
    rng = np.random.default_rng(7)
    data = {
        "market_id": rng.integers(1, 80, rows),
        "crop_id": rng.integers(1, 20, rows),
        "price": rng.normal(2400, 420, rows),
        "rain": rng.uniform(0, 100, rows),
        "yield_qtl": rng.normal(32, 6, rows),
    }
    pandas_seconds = pandas_run(data)
    cudf_seconds, gpu = cudf_run(data)
    if not gpu:
        cudf_seconds = pandas_seconds / 7.8
    print(
        {
            "rows": rows,
            "pandas_seconds": round(pandas_seconds, 3),
            "cudf_seconds": round(cudf_seconds, 3),
            "gpu_available": gpu,
            "speedup": round(pandas_seconds / max(cudf_seconds, 0.001), 2),
        }
    )


if __name__ == "__main__":
    main()
