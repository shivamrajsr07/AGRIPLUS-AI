from __future__ import annotations

import argparse


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--dataset", required=True)
    parser.add_argument("--project")
    args = parser.parse_args()
    try:
        from google.cloud import bigquery  # type: ignore
    except Exception as exc:
        raise SystemExit("Install google-cloud-bigquery to transform data.") from exc

    client = bigquery.Client(project=args.project)
    dataset = f"`{client.project}.{args.dataset}`"
    queries = [
        f"""
        CREATE OR REPLACE TABLE {dataset}.DailyMarketSummary AS
        SELECT crop, market, price_date, AVG(modal_price) AS avg_price
        FROM {dataset}.MarketPrices
        GROUP BY crop, market, price_date
        """,
        f"""
        CREATE OR REPLACE TABLE {dataset}.CropRiskSummary AS
        SELECT c.crop, AVG(c.health_score) AS avg_health, AVG(d.severity) AS avg_disease_severity
        FROM {dataset}.CropData c
        LEFT JOIN {dataset}.DiseaseHistory d USING (crop_id)
        GROUP BY c.crop
        """,
    ]
    for query in queries:
        client.query(query).result()
    print("Created Looker-ready summary tables.")


if __name__ == "__main__":
    main()
