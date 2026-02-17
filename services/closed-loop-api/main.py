"""
Closed-Loop Config API – CRUD and control for service/fault closed loops.
Stateless FastAPI service; DTOs aligned with TR284C/GB1076.
"""
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from api import router as api_router
from config import settings
from health import router as health_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: init DB pool, Redis, etc. if needed
    yield
    # Shutdown
    pass


app = FastAPI(
    title="Closed-Loop Config API",
    description="CRUD and control for service/fault closed loops (TR284C/GB1076)",
    version="0.1.0",
    openapi_url="/openapi.json",
    docs_url="/docs",
    lifespan=lifespan,
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(health_router, tags=["health"])
app.include_router(api_router, prefix="/api/v1/closed-loops", tags=["closed-loops"])


@app.get("/")
async def root():
    return {"service": "closed-loop-api", "version": "0.1.0"}
