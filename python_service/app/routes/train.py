"""Model training trigger route."""

import logging
from fastapi import APIRouter, HTTPException
from app.models.schemas import TrainResponse, TrainRequest
from app.training.trainer import run_training

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/train", tags=["training"])


@router.post("", response_model=TrainResponse)
def train(body: TrainRequest = TrainRequest()) -> TrainResponse:
    """
    Trigger a full model training run.

    This is a long-running synchronous endpoint (can take several minutes).
    In production this would be dispatched to a background task queue;
    for a research / FYP context synchronous execution is acceptable.
    """
    try:
        result = run_training(force_retrain=body.forceRetrain)
        return TrainResponse(**result)
    except RuntimeError as exc:
        logger.error(f"Training failed: {exc}")
        raise HTTPException(status_code=503, detail=str(exc))
    except Exception as exc:
        logger.exception("Unexpected training error")
        raise HTTPException(status_code=500, detail=f"Training error: {exc}")
