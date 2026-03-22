"""Model info / metadata route."""

import logging
from fastapi import APIRouter, HTTPException
from app.models.schemas import ModelInfoResponse
from app.services.model_service import get_metadata, is_model_loaded

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/model", tags=["model"])


@router.get("/info", response_model=ModelInfoResponse)
def model_info() -> ModelInfoResponse:
    """Return metadata about the currently loaded model."""
    if not is_model_loaded():
        raise HTTPException(
            status_code=503,
            detail="No model is loaded.  Call POST /train first.",
        )
    try:
        meta = get_metadata()
        return ModelInfoResponse(
            modelVersion=meta.get("modelVersion", "unknown"),
            trainingDate=meta.get("trainingDate", "unknown"),
            assetUniverse=meta.get("assetUniverse", []),
            featureList=meta.get("featureList", []),
            trainWindow=meta.get("trainWindow", {}),
            valWindow=meta.get("valWindow", {}),
            testWindow=meta.get("testWindow", {}),
            metrics=meta.get("metrics", {}),
        )
    except Exception as exc:
        logger.exception("Failed to load model info")
        raise HTTPException(status_code=500, detail=str(exc))
