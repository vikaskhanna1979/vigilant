"""
Intent Service – Agent orchestration; Intent, Fulfillment, Verification agents.
Tool registry (Closed-Loop API, observability, ticketing); REST chat and "apply"; intent fulfillment verification loop.
"""
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from api import router as api_router
from config import settings
from health import router as health_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    yield


app = FastAPI(
    title="Intent and Agent Orchestration Service",
    description="Intent/Fulfillment/Verification agents; chat and apply; intent fulfillment loop",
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
app.include_router(api_router, prefix="/api/v1", tags=["intent", "chat"])


@app.get("/")
async def root():
    return {"service": "intent-service", "version": "0.1.0"}
