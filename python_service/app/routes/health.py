"""Health check route."""

from fastapi import APIRouter
from app.models.schemas import HealthResponse
from app.services.model_service import is_model_loaded

router = APIRouter(tags=["health"])


@router.get("/health", response_model=HealthResponse)
def health() -> HealthResponse:
    return HealthResponse(
        status="ok",
        modelLoaded=is_model_loaded(),
    )
