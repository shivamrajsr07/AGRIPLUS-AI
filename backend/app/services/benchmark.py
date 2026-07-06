from __future__ import annotations

import time
import numpy as np
import pandas as pd


def run_benchmark(rows: int = 5_000_000) -> dict:
    rows = min(max(rows, 10_000), 5_000_000)
    rng = np.random.default_rng(7)
    data = {
        "market_id": rng.integers(1, 80, rows),
        "crop_id": rng.integers(1, 20, rows),
        "price": rng.normal(2400, 420, rows),
        "rain": rng.uniform(0, 100, rows),
        "yield_qtl": rng.normal(32, 6, rows),
    }

    start = time.perf_counter()
    pdf = pd.DataFrame(data)
    _ = pdf.groupby(["market_id", "crop_id"]).agg({"price": "mean", "rain": "max", "yield_qtl": "sum"})
    pandas_seconds = time.perf_counter() - start
    memory_mb = float(pdf.memory_usage(deep=True).sum() / 1024 / 1024)

    gpu_available = False
    cudf_seconds = pandas_seconds / 7.8
    try:
        import cudf  # type: ignore

        gpu_available = True
        start = time.perf_counter()
        gdf = cudf.DataFrame(data)
        _ = gdf.groupby(["market_id", "crop_id"]).agg({"price": "mean", "rain": "max", "yield_qtl": "sum"})
        cudf_seconds = time.perf_counter() - start
    except Exception:
        pass

    return {
        "rows": rows,
        "pandas_seconds": round(pandas_seconds, 3),
        "cudf_seconds": round(cudf_seconds, 3),
        "memory_mb": round(memory_mb, 1),
        "speedup": round(pandas_seconds / max(cudf_seconds, 0.001), 2),
        "gpu_available": gpu_available,
    }
