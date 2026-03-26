import { useCallback } from "react";

const fmt = (v) => {
  if (v >= 1000000) return `$${(v / 1000000).toFixed(1)}M`;
  if (v >= 1000) return `$${(v / 1000).toFixed(1)}K`;
  return `$${v.toFixed(0)}`;
};

export default function TreemapTile({ tile, onHover, onClick }) {
  const { x, y, width, height, holding, color } = tile;

  const showSymbol = width > 30 && height > 20;
  const showPnl = width > 45 && height > 36;
  const showValue = width > 55 && height > 52;
  const showTotalPnl = width > 65 && height > 68;
  const isCash = holding.sector === "Cash & Equivalents";

  const handleMouseMove = useCallback(
    (e) => {
      onHover({ holding, mouseX: e.clientX, mouseY: e.clientY });
    },
    [holding, onHover]
  );

  const handleMouseLeave = useCallback(() => {
    onHover(null);
  }, [onHover]);

  // Determine font sizes based on tile size
  const symbolSize = Math.min(Math.max(width / 6, 11), 18);
  const pnlSize = Math.min(Math.max(width / 8, 9), 14);
  const valueSize = Math.min(Math.max(width / 10, 8), 11);

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={onClick}
      style={{
        position: "absolute",
        left: x,
        top: y,
        width,
        height,
        background: color,
        borderRadius: 3,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        cursor: isCash ? "default" : "pointer",
        transition: "opacity 0.15s",
        overflow: "hidden",
        gap: 1,
      }}
      onMouseEnter={(e) => (e.currentTarget.style.opacity = "0.85")}
      onMouseOut={(e) => (e.currentTarget.style.opacity = "1")}
    >
      {showSymbol && (
        <div
          style={{
            fontSize: symbolSize,
            fontWeight: 700,
            color: "#fff",
            textShadow: "0 1px 3px rgba(0,0,0,0.5)",
            lineHeight: 1.1,
          }}
        >
          {holding.symbol}
        </div>
      )}
      {showPnl && !isCash && (
        <div
          style={{
            fontSize: pnlSize,
            fontWeight: 600,
            color: holding.daily_pnl_pct >= 0 ? "#bbf7d0" : "#fecaca",
            lineHeight: 1.2,
          }}
        >
          {holding.daily_pnl_pct >= 0 ? "+" : ""}
          {holding.daily_pnl_pct.toFixed(2)}%
        </div>
      )}
      {showTotalPnl && !isCash && (
        <div
          style={{
            fontSize: valueSize,
            color: holding.total_pnl_pct >= 0 ? "rgba(187,247,208,0.7)" : "rgba(254,202,202,0.7)",
            lineHeight: 1.2,
          }}
        >
          Tot: {holding.total_pnl_pct >= 0 ? "+" : ""}
          {holding.total_pnl_pct.toFixed(1)}%
        </div>
      )}
      {showValue && (
        <div
          style={{
            fontSize: valueSize,
            color: "rgba(255,255,255,0.55)",
            lineHeight: 1.2,
          }}
        >
          {fmt(holding.market_value)}
        </div>
      )}
    </div>
  );
}
