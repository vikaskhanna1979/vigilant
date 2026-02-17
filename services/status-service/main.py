"""
Closed-Loop Status Service – aggregate status from DB and/or events; REST and optional WebSocket.
"""
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from api import router as api_router
from config import settings
from health import router as health_router
from websocket_router import router as ws_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    yield


app = FastAPI(
    title="Closed-Loop Status Service",
    description="Aggregate closed-loop status; REST and WebSocket for dashboard",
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
app.include_router(api_router, prefix="/api/v1/status", tags=["status"])
app.include_router(ws_router, tags=["websocket"])


@app.get("/")
async def root():
    return {"service": "status-service", "version": "0.1.0"}
