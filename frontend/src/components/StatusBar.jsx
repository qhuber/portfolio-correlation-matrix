export default function StatusBar({ connected, netLiquidation, totalValue, cash }) {
  const fmt = (v) =>
    v.toLocaleString("en-US", { style: "currency", currency: "USD" });

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "8px 16px",
        background: "#111118",
        borderBottom: "1px solid #1e1e2e",
        fontSize: 13,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <span style={{ fontWeight: 700, fontSize: 15, color: "#fff" }}>
          Portfolio Heatmap
        </span>
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 5,
            color: connected ? "#4ade80" : "#f87171",
            fontSize: 12,
          }}
        >
          <span
            style={{
              width: 7,
              height: 7,
              borderRadius: "50%",
              background: connected ? "#4ade80" : "#f87171",
            }}
          />
          {connected ? "TWS Connected" : "TWS Disconnected (Demo Mode)"}
        </span>
      </div>
      <div style={{ display: "flex", gap: 20, fontSize: 12, color: "#a0a0b0" }}>
        <span>
          NLV: <strong style={{ color: "#fff" }}>{fmt(netLiquidation)}</strong>
        </span>
        <span>
          Holdings: <strong style={{ color: "#fff" }}>{fmt(totalValue - cash)}</strong>
        </span>
        <span>
          Cash: <strong style={{ color: "#fff" }}>{fmt(cash)}</strong>
        </span>
      </div>
    </div>
  );
}
