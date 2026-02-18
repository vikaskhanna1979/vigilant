"""
Closed-Loop Executor – polls active loops, runs detect→analyze→decide→execute→verify,
updates state and status. Run as FastAPI app with background poll loop.
"""
import asyncio
import logging
import httpx
from contextlib import asynccontextmanager
from fastapi import FastAPI

from config import settings
from runner import run_loop

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

_executor_task: asyncio.Task | None = None


async def tick() -> None:
    """Fetch active loops and run each one."""
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            r = await client.get(
                f"{settings.closed_loop_api_url}/api/v1/closed-loops",
                params={"state": "active"},
            )
        if r.status_code != 200:
            return
        loops = r.json()
        if not loops:
            return
        for loop in loops:
            loop_id = loop.get("id")
            if loop.get("state") != "active":
                continue
            logger.info("Running loop %s", loop_id)
            await run_loop(loop)
    except Exception as e:
        logger.warning("Executor tick failed: %s", e)


async def loop_forever() -> None:
    """Poll forever."""
    while True:
        await tick()
        await asyncio.sleep(settings.poll_interval_seconds)


@asynccontextmanager
async def lifespan(app: FastAPI):
    global _executor_task
    _executor_task = asyncio.create_task(loop_forever())
    yield
    if _executor_task:
        _executor_task.cancel()
        try:
            await _executor_task
        except asyncio.CancelledError:
            pass


app = FastAPI(
    title="Closed-Loop Executor",
    description="Polls active closed loops and runs detect→analyze→decide→execute→verify",
    version="0.1.0",
    lifespan=lifespan,
)


@app.get("/health")
async def health():
    return {"status": "ok", "service": "closed-loop-executor"}


@app.get("/")
async def root():
    return {"service": "closed-loop-executor", "version": "0.1.0"}


# A2A-style agent card and run endpoint for orchestrator
@app.get("/api/v1/agent-card")
async def agent_card():
    """A2A-style agent card: capabilities and endpoint for discovery."""
    return {
        "name": "closed-loop-executor",
        "description": "Runs closed loops (detect→analyze→decide→execute→verify)",
        "capabilities": ["closed_loop", "fault"],
        "version": "0.1.0",
    }


@app.post("/api/v1/a2a/run")
async def a2a_run(body: dict):
    """A2A-style run: execute loop(s). body: loop_id (optional), trigger (alarm|timer), context (optional)."""
    loop_id = body.get("loop_id")
    trigger = body.get("trigger", "timer")
    context = body.get("context") or {}
    if loop_id:
        async with httpx.AsyncClient(timeout=10.0) as client:
            r = await client.get(f"{settings.closed_loop_api_url}/api/v1/closed-loops/{loop_id}")
        if r.status_code != 200:
            return {"task_id": "run-1", "status": "failed", "message": "loop not found"}
        loop = r.json()
        if loop.get("state") != "active":
            return {"task_id": "run-1", "status": "failed", "message": "loop not active"}
        await run_loop(loop)
        return {"task_id": "run-1", "status": "completed", "loop_id": loop_id}
    # No loop_id: run all active loops (orchestrator trigger)
    async with httpx.AsyncClient(timeout=10.0) as client:
        r = await client.get(
            f"{settings.closed_loop_api_url}/api/v1/closed-loops",
            params={"state": "active"},
        )
    if r.status_code != 200:
        return {"task_id": "run-all", "status": "failed", "message": "could not list loops"}
    loops = r.json()
    results = []
    for loop in loops:
        if loop.get("state") != "active":
            continue
        await run_loop(loop)
        results.append({"loop_id": str(loop.get("id")), "status": "completed"})
    return {"task_id": "run-all", "status": "completed", "results": results}
