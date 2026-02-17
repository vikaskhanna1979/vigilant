"""
Service Catalog API – TMF633-aligned subset (service specification CRUD).
Stateless; own data store or schema for demo.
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
    title="Service Catalog API (TMF633)",
    description="Service specification CRUD and query",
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
app.include_router(api_router, prefix="/api/v1/serviceSpecification", tags=["serviceSpecification"])


@app.get("/")
async def root():
    return {"service": "catalog-api", "version": "0.1.0"}
