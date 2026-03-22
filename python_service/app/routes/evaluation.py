"""Evaluation summary route."""

import logging
from fastapi import APIRouter, HTTPException
from app.models.schemas import EvaluationSummaryResponse
from app.services.evaluation_service import load_evaluation_summary

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/evaluation", tags=["evaluation"])


@router.get("/summary", response_model=EvaluationSummaryResponse)
def evaluation_summary() -> EvaluationSummaryResponse:
    """Return the evaluation summary derived from the most recent model run."""
    try:
        data = load_evaluation_summary()
        return EvaluationSummaryResponse(**data)
    except FileNotFoundError:
        raise HTTPException(
            status_code=503,
            detail="No trained model found.  Call POST /train first.",
        )
    except Exception as exc:
        logger.exception("Failed to load evaluation summary")
        raise HTTPException(status_code=500, detail=str(exc))
