from fastapi import APIRouter

from app.services.ib_client import ib_client

router = APIRouter(prefix="/api/portfolio", tags=["portfolio"])


@router.get("")
async def get_portfolio():
    """Return portfolio holdings grouped by sector > industry."""
    if not ib_client.is_connected:
        return {
            "sectors": [],
            "total_value": 0,
            "cash": 0,
            "net_liquidation": 0,
            "tws_connected": False,
        }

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

    # Add cash as a sector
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

    return {
        "sectors": sectors,
        "total_value": round(total_value, 2),
        "cash": round(cash, 2),
        "net_liquidation": round(nlv, 2),
        "tws_connected": True,
    }
