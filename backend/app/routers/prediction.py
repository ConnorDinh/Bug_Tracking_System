"""Bug prediction API: train RandomForest, check status, predict module risk."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database.database import get_db
from app.dependencies import get_current_user
from app.schemas.prediction import (ModulePrediction,TrainResponse,ModelStatus,)
from app.services import prediction as prediction_service

router = APIRouter(prefix="/prediction",tags=["Bug Prediction"],dependencies=[Depends(get_current_user)],)


@router.get("/status", response_model=ModelStatus)
def get_model_status():
    """Return whether a persisted model exists and which classes it predicts."""
    trained = prediction_service.is_model_trained()
    return ModelStatus(
        trained=trained,
        model_path=str(prediction_service.MODEL_PATH),
        classes=prediction_service.get_model_classes(),
    )


@router.post("/train", response_model=TrainResponse)
def train_prediction_model(db: Session = Depends(get_db)):
    """Train (or retrain) the module-risk model from DB + synthetic samples."""
    result = prediction_service.train_model(db)
    return TrainResponse(**result)


@router.get("/modules", response_model=list[ModulePrediction])
def predict_modules(db: Session = Depends(get_db)):
    """Predict risk for every module (auto-trains if needed)."""
    return prediction_service.predict_all_modules(db)


@router.get("/modules/{module_id}", response_model=ModulePrediction)
def predict_module(module_id: int, db: Session = Depends(get_db)):
    """Predict risk for a single module."""
    result = prediction_service.predict_module(db, module_id)
    if result is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Module not found",
        )
    return result
