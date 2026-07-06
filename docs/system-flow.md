# System Flow

```mermaid
sequenceDiagram
  participant Farmer
  participant Frontend
  participant API
  participant ML
  participant Data
  participant GPU

  Farmer->>Frontend: Opens AgriPulse AI
  Frontend->>API: GET /dashboard
  API->>Data: Load local SQLite or BigQuery data
  API->>ML: Score crop, disease, market, weather
  ML->>API: Predictions and recommendations
  API->>Frontend: Decision dashboard JSON
  Farmer->>Frontend: Uploads crop image
  Frontend->>API: POST /predict-disease
  API->>ML: Classify or simulate disease
  ML->>API: Diagnosis, confidence, treatment
  Farmer->>Frontend: Opens benchmark
  Frontend->>API: GET /benchmark
  API->>GPU: Pandas vs cuDF aggregation
  GPU->>API: time, memory, speedup
```
