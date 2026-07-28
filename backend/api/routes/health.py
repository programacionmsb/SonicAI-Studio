from fastapi import APIRouter
from backend.config.settings import settings
from backend.models.schemas import HealthResponse

router = APIRouter()


@router.get("/health", response_model=HealthResponse)
async def health_check():
    return HealthResponse(
        status="ok",
        version=settings.APP_VERSION,
        message=f"{settings.APP_NAME} is running",
    )
