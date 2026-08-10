from fastapi import APIRouter, Request
from pydantic import BaseModel

from app.common.settings import Settings

router = APIRouter(tags=["system"])


class HealthResponse(BaseModel):
    status: str
    service: str
    version: str
    environment: str
    request_id: str


@router.get("/health", response_model=HealthResponse, summary="Check API health")
async def health(request: Request) -> HealthResponse:
    settings: Settings = request.app.state.settings
    request_id = request.state.request_id
    return HealthResponse(
        status="ok",
        service=settings.app_name,
        version=settings.app_version,
        environment=settings.app_env,
        request_id=request_id,
    )
