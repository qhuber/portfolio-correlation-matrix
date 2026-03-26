import asyncio
import logging
from datetime import datetime, timedelta

from ib_async import IB, Stock, Contract

from app.config import settings

logger = logging.getLogger(__name__)

# Sector/industry fallback for common stocks when IB data unavailable
SECTOR_FALLBACK = {
    "AAPL": ("Technology", "Consumer Electronics"),
    "MSFT": ("Technology", "Software"),
    "GOOGL": ("Technology", "Internet Services"),
    "GOOG": ("Technology", "Internet Services"),
    "AMZN": ("Consumer Cyclical", "Internet Retail"),
    "NVDA": ("Technology", "Semiconductors"),
    "META": ("Technology", "Social Media"),
    "TSLA": ("Consumer Cyclical", "Auto Manufacturers"),
    "BRK.B": ("Financial Services", "Insurance"),
    "JPM": ("Financial Services", "Banks"),
    "V": ("Financial Services", "Credit Services"),
    "JNJ": ("Healthcare", "Drug Manufacturers"),
    "UNH": ("Healthcare", "Health Care Plans"),
    "XOM": ("Energy", "Oil & Gas Integrated"),
    "PG": ("Consumer Defensive", "Household Products"),
    "MA": ("Financial Services", "Credit Services"),
    "HD": ("Consumer Cyclical", "Home Improvement"),
    "CVX": ("Energy", "Oil & Gas Integrated"),
    "LLY": ("Healthcare", "Drug Manufacturers"),
    "ABBV": ("Healthcare", "Drug Manufacturers"),
    "MRK": ("Healthcare", "Drug Manufacturers"),
    "PEP": ("Consumer Defensive", "Beverages"),
    "KO": ("Consumer Defensive", "Beverages"),
    "COST": ("Consumer Defensive", "Discount Stores"),
    "AVGO": ("Technology", "Semiconductors"),
    "TMO": ("Healthcare", "Diagnostics & Research"),
    "MCD": ("Consumer Cyclical", "Restaurants"),
    "WMT": ("Consumer Defensive", "Discount Stores"),
    "CSCO": ("Technology", "Communication Equipment"),
    "CRM": ("Technology", "Software"),
    "ACN": ("Technology", "IT Services"),
    "ABT": ("Healthcare", "Medical Devices"),
    "DHR": ("Healthcare", "Diagnostics & Research"),
    "LIN": ("Basic Materials", "Specialty Chemicals"),
    "TXN": ("Technology", "Semiconductors"),
    "CMCSA": ("Communication Services", "Entertainment"),
    "NEE": ("Utilities", "Utilities - Regulated Electric"),
    "PM": ("Consumer Defensive", "Tobacco"),
    "VZ": ("Communication Services", "Telecom Services"),
    "T": ("Communication Services", "Telecom Services"),
    "INTC": ("Technology", "Semiconductors"),
    "AMD": ("Technology", "Semiconductors"),
    "NFLX": ("Communication Services", "Entertainment"),
    "DIS": ("Communication Services", "Entertainment"),
    "BA": ("Industrials", "Aerospace & Defense"),
    "CAT": ("Industrials", "Farm & Heavy Construction Machinery"),
    "GS": ("Financial Services", "Capital Markets"),
    "MS": ("Financial Services", "Capital Markets"),
    "BLK": ("Financial Services", "Asset Management"),
    "SPGI": ("Financial Services", "Financial Data & Stock Exchanges"),
    "SPY": ("ETF", "S&P 500 ETF"),
    "QQQ": ("ETF", "Nasdaq 100 ETF"),
    "IWM": ("ETF", "Russell 2000 ETF"),
    "DIA": ("ETF", "Dow Jones ETF"),
    "GLD": ("ETF", "Gold ETF"),
    "SLV": ("ETF", "Silver ETF"),
    "TLT": ("ETF", "Treasury Bond ETF"),
    "XLF": ("ETF", "Financial Sector ETF"),
    "XLK": ("ETF", "Technology Sector ETF"),
    "XLE": ("ETF", "Energy Sector ETF"),
    "XLV": ("ETF", "Healthcare Sector ETF"),
    "XLI": ("ETF", "Industrial Sector ETF"),
    "XLP": ("ETF", "Consumer Staples ETF"),
    "XLY": ("ETF", "Consumer Discretionary ETF"),
    "XLU": ("ETF", "Utilities Sector ETF"),
    "XLB": ("ETF", "Materials Sector ETF"),
    "XLRE": ("ETF", "Real Estate Sector ETF"),
    "VTI": ("ETF", "Total Stock Market ETF"),
    "VOO": ("ETF", "S&P 500 ETF"),
    "VEA": ("ETF", "Developed Markets ETF"),
    "VWO": ("ETF", "Emerging Markets ETF"),
    "BND": ("ETF", "Total Bond Market ETF"),
    "AGG": ("ETF", "Aggregate Bond ETF"),
}


class IBClient:
    def __init__(self):
        self.ib = IB()
        self._connected = False
        self._sector_cache: dict[str, tuple[str, str]] = {}

    async def connect(self):
        if self._connected and self.ib.isConnected():
            return
        try:
            await self.ib.connectAsync(
                host=settings.tws_host,
                port=settings.tws_port,
                clientId=settings.tws_client_id,
            )
            self._connected = True
            logger.info(
                f"Connected to TWS at {settings.tws_host}:{settings.tws_port}"
            )
        except Exception as e:
            self._connected = False
            logger.error(f"Failed to connect to TWS: {e}")
            raise

    async def disconnect(self):
        if self._connected:
            self.ib.disconnect()
            self._connected = False
            logger.info("Disconnected from TWS")

    @property
    def is_connected(self) -> bool:
        return self._connected and self.ib.isConnected()

    async def _ensure_connected(self):
        if not self.is_connected:
            await self.connect()

    # ── Account ──────────────────────────────────────────────

    async def get_account_summary(self) -> dict:
        await self._ensure_connected()
        summary = self.ib.accountSummary()
        result = {}
        for item in summary:
            result[item.tag] = {
                "value": item.value,
                "currency": item.currency,
            }
        return result

    async def get_net_liquidation(self) -> float:
        summary = await self.get_account_summary()
        nlv = summary.get("NetLiquidation", {})
        return float(nlv.get("value", 0))

    async def get_cash_balance(self) -> float:
        summary = await self.get_account_summary()
        cash = summary.get("TotalCashValue", {})
        return float(cash.get("value", 0))

    # ── Positions with enrichment ─────────────────────────────

    async def get_positions_enriched(self) -> list[dict]:
        await self._ensure_connected()
        positions = self.ib.positions()
        result = []
        for pos in positions:
            contract = pos.contract
            symbol = contract.symbol
            sec_type = contract.secType

            # Skip forex/cash positions — we handle cash separately
            if sec_type in ("CASH",):
                continue

            quantity = float(pos.position)
            avg_cost = float(pos.avgCost)

            # Get current market price
            market_price = await self._get_market_price(contract)
            market_value = abs(quantity * market_price)

            # Calculate P&L
            total_pnl = (market_price - avg_cost) * quantity
            total_pnl_pct = ((market_price - avg_cost) / avg_cost * 100) if avg_cost != 0 else 0.0

            # Get daily P&L
            daily_pnl_pct = await self._get_daily_pnl_pct(contract, market_price)

            # Get sector/industry
            sector, industry = await self._get_sector_industry(contract)

            result.append({
                "symbol": symbol,
                "sec_type": sec_type,
                "quantity": quantity,
                "avg_cost": round(avg_cost, 2),
                "market_price": round(market_price, 2),
                "market_value": round(market_value, 2),
                "daily_pnl_pct": round(daily_pnl_pct, 2),
                "total_pnl_pct": round(total_pnl_pct, 2),
                "total_pnl": round(total_pnl, 2),
                "sector": sector,
                "industry": industry,
                "con_id": contract.conId,
            })

        return result

    async def _get_market_price(self, contract: Contract) -> float:
        try:
            tickers = self.ib.reqTickers(contract)
            if tickers:
                t = tickers[0]
                if t.marketPrice() and t.marketPrice() > 0:
                    return float(t.marketPrice())
                if t.last and t.last > 0:
                    return float(t.last)
                if t.close and t.close > 0:
                    return float(t.close)
            # Fallback: request snapshot
            ticker = self.ib.reqMktData(contract, snapshot=True)
            await asyncio.sleep(0.5)
            self.ib.cancelMktData(contract)
            if ticker.marketPrice() and ticker.marketPrice() > 0:
                return float(ticker.marketPrice())
            if ticker.last and ticker.last > 0:
                return float(ticker.last)
            if ticker.close and ticker.close > 0:
                return float(ticker.close)
        except Exception as e:
            logger.debug(f"Error getting price for {contract.symbol}: {e}")
        return 0.0

    async def _get_daily_pnl_pct(self, contract: Contract, current_price: float) -> float:
        try:
            bars = self.ib.reqHistoricalData(
                contract,
                endDateTime="",
                durationStr="2 D",
                barSizeSetting="1 day",
                whatToShow="TRADES",
                useRTH=True,
                formatDate=1,
            )
            if bars and len(bars) >= 1:
                prev_close = float(bars[-1].close) if len(bars) == 1 else float(bars[-2].close)
                if prev_close > 0:
                    return (current_price - prev_close) / prev_close * 100
        except Exception as e:
            logger.debug(f"Error getting daily P&L for {contract.symbol}: {e}")
        return 0.0

    async def _get_sector_industry(self, contract: Contract) -> tuple[str, str]:
        symbol = contract.symbol

        # Check cache
        if symbol in self._sector_cache:
            return self._sector_cache[symbol]

        # Check fallback table
        if symbol in SECTOR_FALLBACK:
            result = SECTOR_FALLBACK[symbol]
            self._sector_cache[symbol] = result
            return result

        # Try IB contract details
        try:
            details_list = await self.ib.reqContractDetailsAsync(contract)
            if details_list:
                d = details_list[0]
                sector = d.industry or d.category or "Other"
                industry = d.subcategory or d.category or "Other"
                if sector and sector != "":
                    result = (sector, industry)
                    self._sector_cache[symbol] = result
                    return result
        except Exception as e:
            logger.debug(f"Error getting sector for {symbol}: {e}")

        result = ("Other", "Other")
        self._sector_cache[symbol] = result
        return result

    # ── Historical data for correlation ───────────────────────

    async def get_historical_closes(
        self, symbols: list[str], period_days: int = 90
    ) -> dict[str, list[float]]:
        await self._ensure_connected()
        result = {}
        duration = f"{period_days} D"

        for symbol in symbols:
            try:
                contract = Stock(symbol, "SMART", "USD")
                bars = self.ib.reqHistoricalData(
                    contract,
                    endDateTime="",
                    durationStr=duration,
                    barSizeSetting="1 day",
                    whatToShow="TRADES",
                    useRTH=True,
                    formatDate=1,
                )
                if bars:
                    result[symbol] = [float(b.close) for b in bars]
            except Exception as e:
                logger.debug(f"Error getting history for {symbol}: {e}")

        return result


ib_client = IBClient()
