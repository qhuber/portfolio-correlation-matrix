from pydantic import BaseModel


class Holding(BaseModel):
    symbol: str
    sec_type: str
    quantity: float
    avg_cost: float
    market_price: float
    market_value: float
    daily_pnl_pct: float
    total_pnl_pct: float
    total_pnl: float
    sector: str
    industry: str
    con_id: int = 0


class SectorGroup(BaseModel):
    name: str
    holdings: list[Holding]
    market_value: float
    weight_pct: float


class PortfolioData(BaseModel):
    sectors: list[SectorGroup]
    total_value: float
    cash: float
    net_liquidation: float
    tws_connected: bool


class CorrelationPair(BaseModel):
    symbol_a: str
    symbol_b: str
    correlation: float


class CorrelationMatrix(BaseModel):
    symbols: list[str]
    matrix: list[list[float]]
    period_days: int
