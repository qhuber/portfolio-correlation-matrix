from fastapi import APIRouter, Query

from app.services.ib_client import ib_client
from app.services.correlation import compute_correlation_matrix

router = APIRouter(prefix="/api/correlation", tags=["correlation"])


@router.get("")
async def get_correlation(period: int = Query(default=90, ge=10, le=365)):
    """Return NxN correlation matrix for all stock positions."""
    if not ib_client.is_connected:
        return {"symbols": [], "matrix": [], "period_days": period}

    # Get stock symbols from positions
    positions = ib_client.ib.positions()
    symbols = []
    for pos in positions:
        c = pos.contract
        if c.secType == "STK" and c.symbol not in symbols:
            symbols.append(c.symbol)

    if len(symbols) < 2:
        return {"symbols": symbols, "matrix": [[1.0]] if symbols else [], "period_days": period}

    # Fetch historical data and compute correlation
    closes = await ib_client.get_historical_closes(symbols, period)
    syms, matrix = compute_correlation_matrix(closes)

    return {"symbols": syms, "matrix": matrix, "period_days": period}
