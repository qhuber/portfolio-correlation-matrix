import asyncio
import json
import logging
from fastapi import WebSocket, WebSocketDisconnect

from app.services.ib_client import ib_client

logger = logging.getLogger(__name__)


class ConnectionManager:
    def __init__(self):
        self.active: list[WebSocket] = []

    async def connect(self, ws: WebSocket):
        await ws.accept()
        self.active.append(ws)

    def disconnect(self, ws: WebSocket):
        self.active.remove(ws)

    async def broadcast(self, data: dict):
        message = json.dumps(data)
        for ws in self.active[:]:
            try:
                await ws.send_text(message)
            except Exception:
                self.active.remove(ws)


manager = ConnectionManager()


async def ws_endpoint(ws: WebSocket):
    await manager.connect(ws)
    try:
        push_task = asyncio.create_task(_push_updates(ws))
        while True:
            data = await ws.receive_text()
            msg = json.loads(data)
            if msg.get("type") == "ping":
                await ws.send_text(json.dumps({"type": "pong"}))
    except WebSocketDisconnect:
        pass
    finally:
        push_task.cancel()
        manager.disconnect(ws)


async def _push_updates(ws: WebSocket):
    """Push portfolio data every 3 seconds."""
    while True:
        try:
            if ib_client.is_connected:
                holdings = await ib_client.get_positions_enriched()
                nlv = await ib_client.get_net_liquidation()
                cash = await ib_client.get_cash_balance()

                # Group by sector
                sector_map: dict[str, list[dict]] = {}
                for h in holdings:
                    sector = h["sector"]
                    if sector not in sector_map:
                        sector_map[sector] = []
                    sector_map[sector].append(h)

                total_holdings_value = sum(h["market_value"] for h in holdings)
                total_value = total_holdings_value + cash

                sectors = []
                for name, sector_holdings in sorted(sector_map.items()):
                    sector_value = sum(h["market_value"] for h in sector_holdings)
                    weight_pct = (sector_value / total_value * 100) if total_value > 0 else 0
                    sectors.append({
                        "name": name,
                        "holdings": sector_holdings,
                        "market_value": round(sector_value, 2),
                        "weight_pct": round(weight_pct, 2),
                    })

                if cash > 0:
                    cash_weight = (cash / total_value * 100) if total_value > 0 else 0
                    sectors.append({
                        "name": "Cash & Equivalents",
                        "holdings": [{
                            "symbol": "CASH",
                            "sec_type": "CASH",
                            "quantity": 1,
                            "avg_cost": cash,
                            "market_price": cash,
                            "market_value": round(cash, 2),
                            "daily_pnl_pct": 0,
                            "total_pnl_pct": 0,
                            "total_pnl": 0,
                            "sector": "Cash & Equivalents",
                            "industry": "Cash",
                            "con_id": 0,
                        }],
                        "market_value": round(cash, 2),
                        "weight_pct": round(cash_weight, 2),
                    })

                await ws.send_text(json.dumps({
                    "type": "update",
                    "sectors": sectors,
                    "total_value": round(total_value, 2),
                    "cash": round(cash, 2),
                    "net_liquidation": round(nlv, 2),
                }))
            else:
                await ws.send_text(json.dumps({
                    "type": "status",
                    "connected": False,
                }))
        except Exception as e:
            logger.debug(f"WebSocket push error: {e}")
        await asyncio.sleep(3)
