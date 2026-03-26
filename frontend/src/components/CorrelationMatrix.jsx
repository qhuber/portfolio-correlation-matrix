import { useMemo, useState, useRef, useEffect } from "react";

function getCorrelationColor(v) {
  // -1 (red) -> 0 (neutral) -> +1 (blue)
  if (v >= 0.8) return "#1e40af";
  if (v >= 0.6) return "#2563eb";
  if (v >= 0.4) return "#3b82f6";
  if (v >= 0.2) return "#60a5fa";
  if (v >= 0.05) return "#3b5a80";
  if (v > -0.05) return "#2a2a3a";
  if (v > -0.2) return "#804040";
  if (v > -0.4) return "#dc2626";
  if (v > -0.6) return "#b91c1c";
  if (v > -0.8) return "#991b1b";
  return "#7f1d1d";
}

export default function CorrelationMatrix({ data, loading }) {
  const containerRef = useRef(null);
  const [dimensions, setDimensions] = useState({ width: 800, height: 500 });
  const [tooltip, setTooltip] = useState(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const { width, height } = entries[0].contentRect;
      setDimensions({ width, height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const { symbols, matrix } = data;
  const n = symbols.length;

  const cellSize = useMemo(() => {
    if (n === 0) return 40;
    const labelSpace = 60;
    const available = Math.min(dimensions.width - labelSpace, dimensions.height - labelSpace);
    return Math.max(Math.min(Math.floor(available / n), 60), 20);
  }, [n, dimensions]);

  const gridSize = cellSize * n;
  const labelWidth = 60;

  if (loading) {
    return (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "#888",
          fontSize: 14,
        }}
      >
        Loading correlation data...
      </div>
    );
  }

  if (n < 2) {
    return (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "#888",
          fontSize: 14,
        }}
      >
        Need at least 2 stock positions to show correlation matrix
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      style={{
        width: "100%",
        height: "100%",
        overflow: "auto",
        background: "#12121a",
        borderRadius: 8,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div style={{ position: "relative" }}>
        {/* Column headers */}
        <div style={{ display: "flex", marginLeft: labelWidth }}>
          {symbols.map((sym, i) => (
            <div
              key={sym}
              style={{
                width: cellSize,
                textAlign: "center",
                fontSize: Math.min(cellSize * 0.35, 11),
                color: "#888",
                fontWeight: 600,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                paddingBottom: 4,
              }}
            >
              {sym}
            </div>
          ))}
        </div>

        {/* Rows */}
        {symbols.map((rowSym, i) => (
          <div key={rowSym} style={{ display: "flex", alignItems: "center" }}>
            {/* Row label */}
            <div
              style={{
                width: labelWidth,
                textAlign: "right",
                paddingRight: 8,
                fontSize: Math.min(cellSize * 0.35, 11),
                color: "#888",
                fontWeight: 600,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {rowSym}
            </div>

            {/* Cells */}
            {symbols.map((colSym, j) => {
              const v = matrix[i][j];
              return (
                <div
                  key={`${i}-${j}`}
                  onMouseEnter={(e) =>
                    setTooltip({
                      symbolA: rowSym,
                      symbolB: colSym,
                      value: v,
                      mouseX: e.clientX,
                      mouseY: e.clientY,
                    })
                  }
                  onMouseMove={(e) =>
                    setTooltip((prev) =>
                      prev ? { ...prev, mouseX: e.clientX, mouseY: e.clientY } : null
                    )
                  }
                  onMouseLeave={() => setTooltip(null)}
                  style={{
                    width: cellSize,
                    height: cellSize,
                    background: getCorrelationColor(v),
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: Math.min(cellSize * 0.3, 10),
                    color: "rgba(255,255,255,0.7)",
                    fontWeight: 500,
                    borderRadius: 1,
                    cursor: "default",
                    border: i === j ? "1px solid rgba(255,255,255,0.2)" : "none",
                  }}
                >
                  {cellSize >= 30 ? v.toFixed(2) : ""}
                </div>
              );
            })}
          </div>
        ))}
      </div>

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
            padding: "8px 12px",
            fontSize: 12,
            color: "#e0e0e0",
            pointerEvents: "none",
            zIndex: 100,
            boxShadow: "0 8px 32px rgba(0,0,0,0.5)",
          }}
        >
          <span style={{ fontWeight: 700 }}>
            {tooltip.symbolA} / {tooltip.symbolB}
          </span>
          <br />
          <span>
            Correlation:{" "}
            <strong
              style={{
                color:
                  tooltip.value > 0.5
                    ? "#60a5fa"
                    : tooltip.value < -0.2
                    ? "#f87171"
                    : "#a0a0b0",
              }}
            >
              {tooltip.value.toFixed(4)}
            </strong>
          </span>
        </div>
      )}
    </div>
  );
}
