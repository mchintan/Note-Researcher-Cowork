from fastapi import APIRouter

from .chat import router as chat_router
from .health import router as health_router
from .models import router as models_router
from .notebooks import router as notebooks_router
from .projects import router as projects_router
from .settings import router as settings_router
from .sources import router as sources_router

api_router = APIRouter()
api_router.include_router(health_router, tags=["health"])
api_router.include_router(settings_router)
api_router.include_router(projects_router)
api_router.include_router(notebooks_router)
api_router.include_router(chat_router)
api_router.include_router(models_router)
api_router.include_router(sources_router)
