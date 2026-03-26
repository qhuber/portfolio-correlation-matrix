import { useState, useEffect, useRef, useCallback } from "react";

export function useWebSocket() {
  const [portfolio, setPortfolio] = useState(null);
  const [twsConnected, setTwsConnected] = useState(false);
  const wsRef = useRef(null);
  const reconnectTimer = useRef(null);

  const connect = useCallback(() => {
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const ws = new WebSocket(`${protocol}//${window.location.host}/ws`);
    wsRef.current = ws;

    ws.onopen = () => {
      console.log("WebSocket connected");
    };

    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.type === "update") {
        setPortfolio({
          sectors: msg.sectors || [],
          totalValue: msg.total_value || 0,
          cash: msg.cash || 0,
          netLiquidation: msg.net_liquidation || 0,
        });
        setTwsConnected(true);
      } else if (msg.type === "status") {
        setTwsConnected(msg.connected);
      }
    };

    ws.onclose = () => {
      setTwsConnected(false);
      reconnectTimer.current = setTimeout(connect, 3000);
    };

    ws.onerror = () => {
      ws.close();
    };
  }, []);

  useEffect(() => {
    connect();
    return () => {
      if (wsRef.current) wsRef.current.close();
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
    };
  }, [connect]);

  return { portfolio, twsConnected };
}
