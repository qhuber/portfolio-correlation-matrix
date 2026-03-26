const BASE = "/api";

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || "Request failed");
  }
  return res.json();
}

export const api = {
  status: () => request("/status"),
  connect: () => request("/connect", { method: "POST" }),
  disconnect: () => request("/disconnect", { method: "POST" }),
  portfolio: () => request("/portfolio"),
  correlation: (period = 90) => request(`/correlation?period=${period}`),
};
