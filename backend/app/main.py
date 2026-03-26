import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.routers import portfolio, correlation
from app.services.ib_client import ib_client
from app.websocket import ws_endpoint

logging.basicConfig(level=logging.INFO)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: connect to TWS
    try:
        await ib_client.connect()
    except Exception as e:
        logging.warning(f"Could not connect to TWS on startup: {e}")
    yield
    # Shutdown
    await ib_client.disconnect()


app = FastAPI(title="Portfolio Correlation Matrix", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# REST routes
app.include_router(portfolio.router)
app.include_router(correlation.router)

# WebSocket
app.add_api_route("/ws", ws_endpoint, methods=["GET"])
app.add_websocket_route("/ws", ws_endpoint)


@app.get("/api/status")
async def status():
    return {"connected": ib_client.is_connected}


@app.post("/api/connect")
async def connect_tws():
    try:
        await ib_client.connect()
        return {"connected": True}
    except Exception as e:
        return {"connected": False, "error": str(e)}


@app.post("/api/disconnect")
async def disconnect_tws():
    await ib_client.disconnect()
    return {"connected": False}
