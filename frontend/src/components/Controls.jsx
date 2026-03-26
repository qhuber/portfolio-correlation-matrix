const btnStyle = (active) => ({
  padding: "5px 14px",
  borderRadius: 6,
  border: "1px solid " + (active ? "#6366f1" : "#2a2a3a"),
  background: active ? "#6366f1" : "transparent",
  color: active ? "#fff" : "#a0a0b0",
  cursor: "pointer",
  fontSize: 12,
  fontWeight: active ? 600 : 400,
  transition: "all 0.15s",
});

export default function Controls({
  view,
  onViewChange,
  sizeBy,
  onSizeByChange,
  correlationPeriod,
  onPeriodChange,
  zoomedSector,
  onZoomOut,
}) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "8px 16px",
        gap: 12,
        fontSize: 12,
      }}
    >
      <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
        <span style={{ color: "#666", marginRight: 4 }}>View:</span>
        <button style={btnStyle(view === "treemap")} onClick={() => onViewChange("treemap")}>
          Heatmap
        </button>
        <button style={btnStyle(view === "correlation")} onClick={() => onViewChange("correlation")}>
          Correlation
        </button>
      </div>

      {view === "treemap" && (
        <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
          {zoomedSector && (
            <button
              style={{
                ...btnStyle(false),
                borderColor: "#f59e0b",
                color: "#f59e0b",
                marginRight: 8,
              }}
              onClick={onZoomOut}
            >
              ← Back to All Sectors
            </button>
          )}
          <span style={{ color: "#666", marginRight: 4 }}>Size by:</span>
          <button style={btnStyle(sizeBy === "value")} onClick={() => onSizeByChange("value")}>
            Market Value
          </button>
          <button style={btnStyle(sizeBy === "weight")} onClick={() => onSizeByChange("weight")}>
            Allocation %
          </button>
        </div>
      )}

      {view === "correlation" && (
        <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
          <span style={{ color: "#666", marginRight: 4 }}>Period:</span>
          {[30, 60, 90, 180, 252].map((p) => (
            <button
              key={p}
              style={btnStyle(correlationPeriod === p)}
              onClick={() => onPeriodChange(p)}
            >
              {p === 252 ? "1Y" : `${p}D`}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
