# Architecture Diagram

```mermaid
flowchart TB
  subgraph Client
    UI[Next.js Farmer Dashboard]
    Map[Leaflet Farm Map]
    Charts[Recharts Analytics]
  end

  subgraph API
    FastAPI[FastAPI Gateway]
    Disease[Crop Disease Service]
    Weather[Weather Intelligence]
    Market[Market Forecasting]
    Reco[AI Recommendation Engine]
    Bench[RAPIDS Benchmark]
  end

  subgraph Data
    SQLite[(SQLite Local)]
    CSV[Generated CSV Data]
    BQ[(BigQuery)]
    GCS[Cloud Storage]
  end

  UI --> FastAPI
  Map --> FastAPI
  Charts --> FastAPI
  FastAPI --> Disease
  FastAPI --> Weather
  FastAPI --> Market
  FastAPI --> Reco
  FastAPI --> Bench
  Disease --> GCS
  Weather --> SQLite
  Market --> SQLite
  SQLite --> CSV
  CSV --> BQ
  Reco --> BQ
```
