"""Model listing and testing endpoints."""

from __future__ import annotations

from fastapi import APIRouter

from ..models.schemas import ModelOut
from ..services import llm_service

router = APIRouter(prefix="/models", tags=["models"])


@router.get("", response_model=list[ModelOut])
async def list_models():
    models = await llm_service.list_available_models()
    return [ModelOut(**m) for m in models]


@router.post("/test")
async def test_model(body: dict):
    model_id = body.get("model_id", "")
    result = await llm_service.test_model(model_id)
    return result
