from pydantic import BaseModel


class DiseasePrediction(BaseModel):
    disease_name: str
    confidence: float
    severity: str
    treatment: str
    estimated_loss_percent: float
    recommendation: str


class BenchmarkResult(BaseModel):
    rows: int
    pandas_seconds: float
    cudf_seconds: float
    memory_mb: float
    speedup: float
    gpu_available: bool
