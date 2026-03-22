"""
FastAPI application entry-point for the Financial Advisor Bot ML service.

Routers
-------
GET  /health                → liveness check + model-loaded flag
POST /train                 → trigger full XGBoost training pipeline
POST /predict               → generate recommendation for a single asset
GET  /evaluation/summary    → evaluation metrics from latest model run
GET  /model/info            → metadata about the loaded model
"""

from __future__ import annotations

import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routes.evaluation import router as evaluation_router
from app.routes.health import router as health_router
from app.routes.model_info import router as model_info_router
from app.routes.predict import router as predict_router
from app.routes.prices import router as prices_router
from app.routes.train import router as train_router

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)-8s | %(name)s — %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S",
)

app = FastAPI(
    title="Financial Advisor Bot — ML Service",
    version="1.0.0",
    description=(
        "XGBoost-powered recommendation engine with explainability, "
        "backtesting, and walk-forward evaluation."
    ),
)

# Allow the Node.js API gateway (and local dev) to call this service.
# In production, restrict origins to the actual API gateway host.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5000"],
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type", "Authorization"],
)

app.include_router(health_router)
app.include_router(train_router)
app.include_router(predict_router)
app.include_router(prices_router)
app.include_router(evaluation_router)
app.include_router(model_info_router)
