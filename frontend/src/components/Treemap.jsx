import { useMemo, useState, useRef, useEffect } from "react";
import * as d3 from "d3";
import TreemapTile from "./TreemapTile.jsx";

function getPnlColor(pct) {
  if (pct > 5) return "#15803d";
  if (pct > 3) return "#16a34a";
  if (pct > 1.5) return "#22c55e";
  if (pct > 0.5) return "#4ade80";
  if (pct > 0.1) return "#356a4a";
  if (pct > -0.1) return "#2a2a3a";
  if (pct > -0.5) return "#6b3a3a";
  if (pct > -1.5) return "#dc2626";
  if (pct > -3) return "#b91c1c";
  if (pct > -5) return "#991b1b";
  return "#7f1d1d";
}

function getCashColor() {
  return "#1e3a5f";
}

export default function Treemap({ data, sizeBy, zoomedSector, onSectorClick }) {
  const containerRef = useRef(null);
  const [dimensions, setDimensions] = useState({ width: 800, height: 500 });
  const [tooltip, setTooltip] = useState(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const { width, height } = entries[0].contentRect;
      setDimensions({ width: Math.max(width, 200), height: Math.max(height, 200) });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const { tiles, sectorLabels } = useMemo(() => {
    const { sectors, totalValue } = data;
    const { width, height } = dimensions;

    // Filter to zoomed sector if applicable
    const activeSectors = zoomedSector
      ? sectors.filter((s) => s.name === zoomedSector)
      : sectors;

    // Build hierarchy: root -> sectors -> holdings
    const hierarchyData = {
      name: "Portfolio",
      children: activeSectors.map((sector) => ({
        name: sector.name,
        children: sector.holdings.map((h) => ({
          name: h.symbol,
          holding: h,
          value:
            sizeBy === "value"
              ? Math.max(h.market_value, 1)
              : Math.max(
                  (h.market_value / (totalValue || 1)) * 100,
                  0.01
                ),
        })),
      })),
    };

    const root = d3
      .hierarchy(hierarchyData)
      .sum((d) => d.value || 0)
      .sort((a, b) => (b.value || 0) - (a.value || 0));

    d3.treemap()
      .size([width, height])
      .paddingOuter(3)
      .paddingTop(zoomedSector ? 4 : 22)
      .paddingInner(2)
      .round(true)(root);

    const tiles = [];
    const sectorLabels = [];

    for (const sectorNode of root.children || []) {
      // Sector label
      sectorLabels.push({
        name: sectorNode.data.name,
        x: sectorNode.x0,
        y: sectorNode.y0,
        width: sectorNode.x1 - sectorNode.x0,
      });

      for (const leaf of sectorNode.leaves()) {
        const h = leaf.data.holding;
        if (!h) continue;
        const w = leaf.x1 - leaf.x0;
        const ht = leaf.y1 - leaf.y0;
        if (w < 2 || ht < 2) continue;

        tiles.push({
          key: h.symbol + "-" + h.con_id,
          x: leaf.x0,
          y: leaf.y0,
          width: w,
          height: ht,
          holding: h,
          color:
            h.sector === "Cash & Equivalents"
              ? getCashColor()
              : getPnlColor(h.daily_pnl_pct),
          sectorName: sectorNode.data.name,
        });
      }
    }

    return { tiles, sectorLabels };
  }, [data, dimensions, sizeBy, zoomedSector]);

  return (
    <div
      ref={containerRef}
      style={{
        width: "100%",
        height: "100%",
        position: "relative",
        borderRadius: 8,
        overflow: "hidden",
        background: "#12121a",
      }}
    >
      {/* Sector labels */}
      {!zoomedSector &&
        sectorLabels.map((s) => (
          <div
            key={s.name}
            style={{
              position: "absolute",
              left: s.x + 6,
              top: s.y + 3,
              fontSize: 11,
              fontWeight: 600,
              color: "#888",
              pointerEvents: "none",
              textTransform: "uppercase",
              letterSpacing: "0.5px",
              zIndex: 2,
              whiteSpace: "nowrap",
              overflow: "hidden",
              maxWidth: s.width - 12,
              textOverflow: "ellipsis",
            }}
          >
            {s.name}
          </div>
        ))}

      {/* Tiles */}
      {tiles.map((tile) => (
        <TreemapTile
          key={tile.key}
          tile={tile}
          onHover={setTooltip}
          onClick={() => {
            if (!zoomedSector) onSectorClick(tile.sectorName);
          }}
        />
      ))}

      {/* Tooltip */}
      {tooltip && (
        <div
          style={{
            position: "fixed",
            left: tooltip.mouseX + 14,
            top: tooltip.mouseY - 10,
            background: "#1a1a2e",
            border: "1px solid #333",
            borderRadius: 8,
            padding: "10px 14px",
            fontSize: 12,
            color: "#e0e0e0",
            pointerEvents: "none",
            zIndex: 100,
            minWidth: 180,
            boxShadow: "0 8px 32px rgba(0,0,0,0.5)",
          }}
        >
          <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 6 }}>
            {tooltip.holding.symbol}
          </div>
          <div style={{ color: "#888", marginBottom: 6 }}>
            {tooltip.holding.sector} &rsaquo; {tooltip.holding.industry}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "3px 16px" }}>
            <span style={{ color: "#888" }}>Shares:</span>
            <span style={{ textAlign: "right" }}>{tooltip.holding.quantity}</span>
            <span style={{ color: "#888" }}>Avg Cost:</span>
            <span style={{ textAlign: "right" }}>${tooltip.holding.avg_cost.toFixed(2)}</span>
            <span style={{ color: "#888" }}>Price:</span>
            <span style={{ textAlign: "right" }}>${tooltip.holding.market_price.toFixed(2)}</span>
            <span style={{ color: "#888" }}>Value:</span>
            <span style={{ textAlign: "right" }}>
              ${tooltip.holding.market_value.toLocaleString()}
            </span>
            <span style={{ color: "#888" }}>Day P&L:</span>
            <span
              style={{
                textAlign: "right",
                color: tooltip.holding.daily_pnl_pct >= 0 ? "#4ade80" : "#f87171",
              }}
            >
              {tooltip.holding.daily_pnl_pct >= 0 ? "+" : ""}
              {tooltip.holding.daily_pnl_pct.toFixed(2)}%
            </span>
            <span style={{ color: "#888" }}>Total P&L:</span>
            <span
              style={{
                textAlign: "right",
                color: tooltip.holding.total_pnl >= 0 ? "#4ade80" : "#f87171",
              }}
            >
              {tooltip.holding.total_pnl >= 0 ? "+" : ""}$
              {tooltip.holding.total_pnl.toFixed(0)}
              {" ("}
              {tooltip.holding.total_pnl_pct >= 0 ? "+" : ""}
              {tooltip.holding.total_pnl_pct.toFixed(1)}%)
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
