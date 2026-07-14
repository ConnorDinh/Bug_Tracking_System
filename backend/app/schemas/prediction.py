"""Pydantic schemas for ML training status and module risk predictions."""

from pydantic import BaseModel
from typing import Optional


class ModuleFeatures(BaseModel):
    total_bugs: int
    open_bugs: int
    critical_bugs: int
    high_severity_bugs: int
    reopened_bugs: int
    reopen_rate: float


class ModulePrediction(BaseModel):
    module_id: int
    module: str
    predicted_risk: str
    confidence: float
    probabilities: dict[str, float]
    features: ModuleFeatures
    model_used: bool


class TrainResponse(BaseModel):
    status: str
    samples_used: int
    real_modules: int
    synthetic_samples: int
    accuracy: Optional[float] = None
    classes: list[str]


class ModelStatus(BaseModel):
    trained: bool
    model_path: str
    classes: list[str] = []
