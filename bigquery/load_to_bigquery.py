from __future__ import annotations

import argparse
from pathlib import Path


TABLES = {
    "crop_data.csv": "CropData",
    "weather.csv": "Weather",
    "market_prices.csv": "MarketPrices",
    "disease_history.csv": "DiseaseHistory",
    "predictions.csv": "Predictions",
}


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--dataset", required=True)
    parser.add_argument("--project")
    args = parser.parse_args()
    try:
        from google.cloud import bigquery  # type: ignore
    except Exception as exc:
        raise SystemExit("Install google-cloud-bigquery to load data.") from exc

    client = bigquery.Client(project=args.project)
    root = Path(__file__).resolve().parents[1] / "datasets"
    dataset_id = f"{client.project}.{args.dataset}"
    client.create_dataset(bigquery.Dataset(dataset_id), exists_ok=True)
    for csv_name, table in TABLES.items():
        path = root / csv_name
        job_config = bigquery.LoadJobConfig(source_format=bigquery.SourceFormat.CSV, skip_leading_rows=1, autodetect=True, write_disposition="WRITE_TRUNCATE")
        with path.open("rb") as handle:
            job = client.load_table_from_file(handle, f"{dataset_id}.{table}", job_config=job_config)
        job.result()
        print(f"Loaded {path.name} -> {dataset_id}.{table}")


if __name__ == "__main__":
    main()
