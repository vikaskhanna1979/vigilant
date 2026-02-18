"""Orchestrator service – A2A discover and invoke execution agents on trigger (e.g. alarm)."""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from api import router as api_router
from config import settings

app = FastAPI(
    title="Closed-Loop Orchestrator",
    description="Discovers execution agents via A2A and invokes them on trigger (alarm/timer)",
    version="0.1.0",
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(api_router)


@app.get("/health")
async def health():
    return {"status": "ok", "service": "orchestrator"}


@app.get("/")
async def root():
    return {"service": "orchestrator", "version": "0.1.0"}
