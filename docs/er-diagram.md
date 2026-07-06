# ER Diagram

```mermaid
erDiagram
  FARMERS ||--o{ CROP_DATA : owns
  FARMERS ||--o{ SENSOR_READINGS : monitors
  CROP_DATA ||--o{ DISEASE_HISTORY : records
  CROP_DATA ||--o{ PREDICTIONS : produces
  WEATHER ||--o{ PREDICTIONS : influences
  MARKET_PRICES ||--o{ PREDICTIONS : influences

  FARMERS {
    string farmer_id
    string name
    string village
    float lat
    float lng
  }
  CROP_DATA {
    string crop_id
    string farmer_id
    string crop
    float acreage
    float health_score
    float expected_yield
  }
  WEATHER {
    string region
    date observed_at
    float temperature
    float humidity
    float rain_probability
  }
  MARKET_PRICES {
    string market
    string crop
    date price_date
    float modal_price
  }
  DISEASE_HISTORY {
    string crop_id
    string disease
    float severity
    date detected_at
  }
  PREDICTIONS {
    string prediction_id
    string crop_id
    string type
    float confidence
    string recommendation
  }
```
