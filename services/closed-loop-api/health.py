"""Health and readiness for orchestration and gateway routing."""
from fastapi import APIRouter

router = APIRouter()


@router.get("/health")
async def health():
    """Liveness: is the process up."""
    return {"status": "ok"}


@router.get("/ready")
async def ready():
    """Readiness: can accept traffic (DB, Redis optional checks)."""
    return {"status": "ready"}
