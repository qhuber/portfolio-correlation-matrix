import { useState, useCallback } from "react";
import { useWebSocket } from "./hooks/useWebSocket.js";
import { api } from "./hooks/useApi.js";
import StatusBar from "./components/StatusBar.jsx";
import Controls from "./components/Controls.jsx";
import Treemap from "./components/Treemap.jsx";
import CorrelationMatrix from "./components/CorrelationMatrix.jsx";
import Legend from "./components/Legend.jsx";

const DEMO_DATA = {
  sectors: [
    {
      name: "Technology",
      market_value: 45200,
      weight_pct: 35.2,
      holdings: [
        { symbol: "AAPL", sec_type: "STK", quantity: 50, avg_cost: 165.0, market_price: 178.5, market_value: 8925, daily_pnl_pct: 1.23, total_pnl_pct: 8.18, total_pnl: 675, sector: "Technology", industry: "Consumer Electronics", con_id: 1 },
        { symbol: "MSFT", sec_type: "STK", quantity: 30, avg_cost: 340.0, market_price: 415.2, market_value: 12456, daily_pnl_pct: -0.45, total_pnl_pct: 22.12, total_pnl: 2256, sector: "Technology", industry: "Software", con_id: 2 },
        { symbol: "NVDA", sec_type: "STK", quantity: 20, avg_cost: 450.0, market_price: 875.0, market_value: 17500, daily_pnl_pct: 3.21, total_pnl_pct: 94.44, total_pnl: 8500, sector: "Technology", industry: "Semiconductors", con_id: 3 },
        { symbol: "CRM", sec_type: "STK", quantity: 25, avg_cost: 220.0, market_price: 252.76, market_value: 6319, daily_pnl_pct: 0.82, total_pnl_pct: 14.89, total_pnl: 819, sector: "Technology", industry: "Software", con_id: 4 },
      ],
    },
    {
      name: "Healthcare",
      market_value: 22800,
      weight_pct: 17.8,
      holdings: [
        { symbol: "UNH", sec_type: "STK", quantity: 15, avg_cost: 480.0, market_price: 525.0, market_value: 7875, daily_pnl_pct: -1.12, total_pnl_pct: 9.38, total_pnl: 675, sector: "Healthcare", industry: "Health Care Plans", con_id: 5 },
        { symbol: "LLY", sec_type: "STK", quantity: 12, avg_cost: 580.0, market_price: 742.5, market_value: 8910, daily_pnl_pct: 2.05, total_pnl_pct: 28.02, total_pnl: 1950, sector: "Healthcare", industry: "Drug Manufacturers", con_id: 6 },
        { symbol: "JNJ", sec_type: "STK", quantity: 40, avg_cost: 148.0, market_price: 150.38, market_value: 6015, daily_pnl_pct: -0.22, total_pnl_pct: 1.61, total_pnl: 95.2, sector: "Healthcare", industry: "Drug Manufacturers", con_id: 7 },
      ],
    },
    {
      name: "Financial Services",
      market_value: 18500,
      weight_pct: 14.4,
      holdings: [
        { symbol: "JPM", sec_type: "STK", quantity: 35, avg_cost: 165.0, market_price: 195.0, market_value: 6825, daily_pnl_pct: 0.67, total_pnl_pct: 18.18, total_pnl: 1050, sector: "Financial Services", industry: "Banks", con_id: 8 },
        { symbol: "V", sec_type: "STK", quantity: 25, avg_cost: 245.0, market_price: 278.0, market_value: 6950, daily_pnl_pct: -0.35, total_pnl_pct: 13.47, total_pnl: 825, sector: "Financial Services", industry: "Credit Services", con_id: 9 },
        { symbol: "GS", sec_type: "STK", quantity: 10, avg_cost: 380.0, market_price: 472.5, market_value: 4725, daily_pnl_pct: 1.45, total_pnl_pct: 24.34, total_pnl: 925, sector: "Financial Services", industry: "Capital Markets", con_id: 10 },
      ],
    },
    {
      name: "Consumer Cyclical",
      market_value: 14200,
      weight_pct: 11.1,
      holdings: [
        { symbol: "AMZN", sec_type: "STK", quantity: 45, avg_cost: 145.0, market_price: 185.0, market_value: 8325, daily_pnl_pct: 1.78, total_pnl_pct: 27.59, total_pnl: 1800, sector: "Consumer Cyclical", industry: "Internet Retail", con_id: 11 },
        { symbol: "TSLA", sec_type: "STK", quantity: 20, avg_cost: 225.0, market_price: 293.75, market_value: 5875, daily_pnl_pct: -2.34, total_pnl_pct: 30.56, total_pnl: 1375, sector: "Consumer Cyclical", industry: "Auto Manufacturers", con_id: 12 },
      ],
    },
    {
      name: "Energy",
      market_value: 8900,
      weight_pct: 6.9,
      holdings: [
        { symbol: "XOM", sec_type: "STK", quantity: 50, avg_cost: 95.0, market_price: 108.0, market_value: 5400, daily_pnl_pct: -0.88, total_pnl_pct: 13.68, total_pnl: 650, sector: "Energy", industry: "Oil & Gas Integrated", con_id: 13 },
        { symbol: "CVX", sec_type: "STK", quantity: 25, avg_cost: 150.0, market_price: 140.0, market_value: 3500, daily_pnl_pct: -1.52, total_pnl_pct: -6.67, total_pnl: -250, sector: "Energy", industry: "Oil & Gas Integrated", con_id: 14 },
      ],
    },
    {
      name: "Consumer Defensive",
      market_value: 6800,
      weight_pct: 5.3,
      holdings: [
        { symbol: "PG", sec_type: "STK", quantity: 25, avg_cost: 155.0, market_price: 162.0, market_value: 4050, daily_pnl_pct: 0.31, total_pnl_pct: 4.52, total_pnl: 175, sector: "Consumer Defensive", industry: "Household Products", con_id: 15 },
        { symbol: "KO", sec_type: "STK", quantity: 50, avg_cost: 56.0, market_price: 55.0, market_value: 2750, daily_pnl_pct: -0.18, total_pnl_pct: -1.79, total_pnl: -50, sector: "Consumer Defensive", industry: "Beverages", con_id: 16 },
      ],
    },
    {
      name: "ETF",
      market_value: 5200,
      weight_pct: 4.1,
      holdings: [
        { symbol: "GLD", sec_type: "STK", quantity: 30, avg_cost: 168.0, market_price: 173.33, market_value: 5200, daily_pnl_pct: 0.55, total_pnl_pct: 3.17, total_pnl: 160, sector: "ETF", industry: "Gold ETF", con_id: 17 },
      ],
    },
    {
      name: "Cash & Equivalents",
      market_value: 6700,
      weight_pct: 5.2,
      holdings: [
        { symbol: "CASH", sec_type: "CASH", quantity: 1, avg_cost: 6700, market_price: 6700, market_value: 6700, daily_pnl_pct: 0, total_pnl_pct: 0, total_pnl: 0, sector: "Cash & Equivalents", industry: "Cash", con_id: 0 },
      ],
    },
  ],
  totalValue: 128300,
  cash: 6700,
  netLiquidation: 128300,
};

const DEMO_CORRELATION = {
  symbols: ["AAPL", "MSFT", "NVDA", "CRM", "UNH", "LLY", "JNJ", "JPM", "V", "GS", "AMZN", "TSLA", "XOM", "CVX", "PG", "KO", "GLD"],
  matrix: [
    [1.0, 0.82, 0.75, 0.78, 0.35, 0.42, 0.25, 0.55, 0.62, 0.48, 0.80, 0.65, 0.15, 0.12, 0.30, 0.28, -0.10],
    [0.82, 1.0, 0.78, 0.85, 0.38, 0.40, 0.22, 0.52, 0.60, 0.45, 0.76, 0.58, 0.18, 0.15, 0.32, 0.25, -0.08],
    [0.75, 0.78, 1.0, 0.72, 0.28, 0.35, 0.15, 0.42, 0.50, 0.40, 0.72, 0.68, 0.10, 0.08, 0.20, 0.18, -0.15],
    [0.78, 0.85, 0.72, 1.0, 0.32, 0.38, 0.20, 0.50, 0.58, 0.42, 0.75, 0.55, 0.15, 0.12, 0.28, 0.22, -0.12],
    [0.35, 0.38, 0.28, 0.32, 1.0, 0.65, 0.58, 0.42, 0.45, 0.38, 0.32, 0.22, 0.25, 0.28, 0.48, 0.52, 0.05],
    [0.42, 0.40, 0.35, 0.38, 0.65, 1.0, 0.52, 0.38, 0.42, 0.35, 0.38, 0.30, 0.20, 0.22, 0.42, 0.45, 0.02],
    [0.25, 0.22, 0.15, 0.20, 0.58, 0.52, 1.0, 0.35, 0.38, 0.30, 0.22, 0.12, 0.30, 0.32, 0.55, 0.58, 0.10],
    [0.55, 0.52, 0.42, 0.50, 0.42, 0.38, 0.35, 1.0, 0.72, 0.85, 0.48, 0.35, 0.45, 0.42, 0.40, 0.35, -0.05],
    [0.62, 0.60, 0.50, 0.58, 0.45, 0.42, 0.38, 0.72, 1.0, 0.68, 0.58, 0.42, 0.35, 0.32, 0.42, 0.38, -0.02],
    [0.48, 0.45, 0.40, 0.42, 0.38, 0.35, 0.30, 0.85, 0.68, 1.0, 0.42, 0.35, 0.48, 0.45, 0.35, 0.30, -0.08],
    [0.80, 0.76, 0.72, 0.75, 0.32, 0.38, 0.22, 0.48, 0.58, 0.42, 1.0, 0.62, 0.12, 0.10, 0.28, 0.25, -0.12],
    [0.65, 0.58, 0.68, 0.55, 0.22, 0.30, 0.12, 0.35, 0.42, 0.35, 0.62, 1.0, 0.08, 0.05, 0.15, 0.12, -0.18],
    [0.15, 0.18, 0.10, 0.15, 0.25, 0.20, 0.30, 0.45, 0.35, 0.48, 0.12, 0.08, 1.0, 0.92, 0.35, 0.32, 0.15],
    [0.12, 0.15, 0.08, 0.12, 0.28, 0.22, 0.32, 0.42, 0.32, 0.45, 0.10, 0.05, 0.92, 1.0, 0.38, 0.35, 0.18],
    [0.30, 0.32, 0.20, 0.28, 0.48, 0.42, 0.55, 0.40, 0.42, 0.35, 0.28, 0.15, 0.35, 0.38, 1.0, 0.78, 0.12],
    [0.28, 0.25, 0.18, 0.22, 0.52, 0.45, 0.58, 0.35, 0.38, 0.30, 0.25, 0.12, 0.32, 0.35, 0.78, 1.0, 0.15],
    [-0.10, -0.08, -0.15, -0.12, 0.05, 0.02, 0.10, -0.05, -0.02, -0.08, -0.12, -0.18, 0.15, 0.18, 0.12, 0.15, 1.0],
  ],
  period_days: 90,
};

export default function App() {
  const { portfolio, twsConnected } = useWebSocket();
  const [view, setView] = useState("treemap");
  const [sizeBy, setSizeBy] = useState("value");
  const [correlationData, setCorrelationData] = useState(null);
  const [correlationPeriod, setCorrelationPeriod] = useState(90);
  const [loadingCorrelation, setLoadingCorrelation] = useState(false);
  const [zoomedSector, setZoomedSector] = useState(null);

  // Use live data if connected, otherwise demo
  const data = portfolio || DEMO_DATA;
  const corrData = correlationData || DEMO_CORRELATION;

  const fetchCorrelation = useCallback(async (period) => {
    setLoadingCorrelation(true);
    try {
      const result = await api.correlation(period);
      setCorrelationData(result);
    } catch (e) {
      console.error("Failed to fetch correlation:", e);
    } finally {
      setLoadingCorrelation(false);
    }
  }, []);

  const handleViewChange = useCallback(
    (v) => {
      setView(v);
      if (v === "correlation" && !correlationData && twsConnected) {
        fetchCorrelation(correlationPeriod);
      }
    },
    [correlationData, twsConnected, correlationPeriod, fetchCorrelation]
  );

  return (
    <>
      <StatusBar
        connected={twsConnected}
        netLiquidation={data.netLiquidation}
        totalValue={data.totalValue}
        cash={data.cash}
      />
      <Controls
        view={view}
        onViewChange={handleViewChange}
        sizeBy={sizeBy}
        onSizeByChange={setSizeBy}
        correlationPeriod={correlationPeriod}
        onPeriodChange={(p) => {
          setCorrelationPeriod(p);
          if (view === "correlation" && twsConnected) fetchCorrelation(p);
        }}
        zoomedSector={zoomedSector}
        onZoomOut={() => setZoomedSector(null)}
      />
      <div style={{ flex: 1, padding: "0 12px 12px", minHeight: 0 }}>
        {view === "treemap" ? (
          <Treemap
            data={data}
            sizeBy={sizeBy}
            zoomedSector={zoomedSector}
            onSectorClick={setZoomedSector}
          />
        ) : (
          <CorrelationMatrix
            data={corrData}
            loading={loadingCorrelation}
          />
        )}
      </div>
      <Legend view={view} />
    </>
  );
}
