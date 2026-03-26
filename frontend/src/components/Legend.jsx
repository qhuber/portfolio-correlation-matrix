export default function Legend({ view }) {
  if (view === "treemap") {
    const stops = [
      { label: "-5%+", color: "#7f1d1d" },
      { label: "-3%", color: "#b91c1c" },
      { label: "-1%", color: "#dc2626" },
      { label: "0%", color: "#2a2a3a" },
      { label: "+1%", color: "#4ade80" },
      { label: "+3%", color: "#16a34a" },
      { label: "+5%+", color: "#15803d" },
    ];
    return (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "6px 16px 10px",
          gap: 4,
          fontSize: 10,
          color: "#666",
        }}
      >
        <span style={{ marginRight: 6 }}>Daily P&L:</span>
        {stops.map((s) => (
          <div key={s.label} style={{ display: "flex", alignItems: "center", gap: 3 }}>
            <div
              style={{
                width: 28,
                height: 10,
                background: s.color,
                borderRadius: 2,
              }}
            />
            <span>{s.label}</span>
          </div>
        ))}
        <div style={{ display: "flex", alignItems: "center", gap: 3, marginLeft: 12 }}>
          <div style={{ width: 28, height: 10, background: "#1e3a5f", borderRadius: 2 }} />
          <span>Cash</span>
        </div>
      </div>
    );
  }

  // Correlation legend
  const stops = [
    { label: "-1.0", color: "#7f1d1d" },
    { label: "-0.5", color: "#dc2626" },
    { label: "0", color: "#2a2a3a" },
    { label: "+0.5", color: "#3b82f6" },
    { label: "+1.0", color: "#1e40af" },
  ];
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "6px 16px 10px",
        gap: 4,
        fontSize: 10,
        color: "#666",
      }}
    >
      <span style={{ marginRight: 6 }}>Correlation:</span>
      {stops.map((s) => (
        <div key={s.label} style={{ display: "flex", alignItems: "center", gap: 3 }}>
          <div
            style={{
              width: 28,
              height: 10,
              background: s.color,
              borderRadius: 2,
            }}
          />
          <span>{s.label}</span>
        </div>
      ))}
    </div>
  );
}
