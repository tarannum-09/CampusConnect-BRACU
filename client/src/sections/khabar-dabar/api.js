// This API helper calls only the Khabar Dabar backend routes under /api/khabar-dabar.
const BASE = import.meta.env.VITE_API_URL || ""; // empty = same origin (Vite proxy in dev)

function getToken() {
  try {
    const stored = JSON.parse(sessionStorage.getItem("campusconnect-auth") || "{}");
    return stored.token || "";
  } catch {
    return "";
  }
}

async function request(path, { method = "GET", body } = {}) {
  let res;
  try {
    res = await fetch(`${BASE}/api${path}`, {
      method,
      headers: { "Content-Type": "application/json", ...(getToken() && { Authorization: `Bearer ${getToken()}` }) },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new Error("Can't reach the server. Check that the backend is running.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || "Something went wrong");
  return data;
}

export const api = {
  foods: () => request("/khabar-dabar/foods"),
  stations: () => request("/khabar-dabar/stations"),
  categories: () => request("/khabar-dabar/categories"),
  // ===== FEATURE: KD meal-hour API - START =====
  menuHours: () => request("/khabar-dabar/menu-hours"),
  saveMenuHours: (schedule) => request("/khabar-dabar/menu-hours", { method: "PUT", body: schedule }),
  // ===== FEATURE: KD meal-hour API - END =====
  addFood: (food) => request("/khabar-dabar/foods", { method: "POST", body: food }),
  updateFood: (id, food) => request(`/khabar-dabar/foods/${id}`, { method: "PUT", body: food }),
  deleteFood: (id) => request(`/khabar-dabar/foods/${id}`, { method: "DELETE" }),
  startPayment: (order) => request("/khabar-dabar/orders", { method: "POST", body: order }),
  retryPayment: (id, phone) => request(`/khabar-dabar/orders/${id}/retry-payment`, { method: "POST", body: { phone } }),
  order: (id) => request(`/khabar-dabar/orders/${id}`),
  orders: () => request("/khabar-dabar/orders"),
  setOrderStatus: (id, status) => request(`/khabar-dabar/orders/${id}/status`, { method: "PATCH", body: { status } }),
  verifyPickup: (id, token) => request(`/khabar-dabar/orders/${id}/pickup-verify`, { method: "PATCH", body: { token } }),
  setAvailability: (id, available) => request(`/khabar-dabar/foods/${id}/availability`, { method: "PATCH", body: { available } }),
};
