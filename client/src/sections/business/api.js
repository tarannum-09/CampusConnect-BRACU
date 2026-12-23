// This helper calls only the Business Section API routes under /api/business.
const BASE = import.meta.env.VITE_API_URL || "";

// Read the shared CampusConnect login token from session storage.
function getToken() {
  try {
    const stored = JSON.parse(sessionStorage.getItem("campusconnect-auth") || "{}");
    return stored.token || "";
  } catch {
    return "";
  }
}

// Send a JSON request to the Business backend with the login token.
async function request(path, { method = "GET", body } = {}) {
  let res;
  try {
    res = await fetch(`${BASE}/api/business${path}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(getToken() && { Authorization: `Bearer ${getToken()}` }),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error("Cannot reach the CampusConnect server. Check that the backend is running.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || "Something went wrong");
  return data;
}

// Turn a filter object into a URL query string, skipping empty values.
function toQuery(params = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") query.set(key, value);
  });
  const text = query.toString();
  return text ? `?${text}` : "";
}

export const bzApi = {
  categories: () => request("/categories"),

  // Module 1: business profiles and admin approval
  myBusinesses: () => request("/businesses/mine"),
  createBusiness: (body) => request("/businesses", { method: "POST", body }),
  updateBusiness: (id, body) => request(`/businesses/${id}`, { method: "PUT", body }),
  pendingBusinesses: () => request("/admin/pending"),
  approveBusiness: (id) => request(`/admin/${id}/approve`, { method: "PATCH" }),
  rejectBusiness: (id, rejectionReason) => request(`/admin/${id}/reject`, { method: "PATCH", body: { rejectionReason } }),

  // Module 1: products
  businessProducts: (businessId) => request(`/businesses/${businessId}/products`),
  addProduct: (businessId, body) => request(`/businesses/${businessId}/products`, { method: "POST", body }),
  updateProduct: (id, body) => request(`/products/${id}`, { method: "PUT", body }),
  setAvailability: (id, isAvailable) => request(`/products/${id}/availability`, { method: "PATCH", body: { isAvailable } }),
  deleteProduct: (id) => request(`/products/${id}`, { method: "DELETE" }),

  // Module 2: search, inquiries, reviews
  searchBusinesses: (filters) => request(`/businesses${toQuery(filters)}`),
  searchProducts: (filters) => request(`/products${toQuery(filters)}`),
  business: (id) => request(`/businesses/${id}`),
  inquiries: (box) => request(`/inquiries${toQuery({ box })}`),
  inquiry: (id) => request(`/inquiries/${id}`),
  sendInquiry: (body) => request("/inquiries", { method: "POST", body }),
  reply: (id, message) => request(`/inquiries/${id}/replies`, { method: "POST", body: { message } }),
  closeInquiry: (id) => request(`/inquiries/${id}/close`, { method: "PATCH" }),
  reviews: (businessId) => request(`/businesses/${businessId}/reviews`),
  sendReview: (body) => request("/reviews", { method: "POST", body }),

  // Module 3: orders and analytics
  placeOrder: (body) => request("/orders", { method: "POST", body }),
  orders: (box) => request(`/orders${toQuery({ box })}`),
  setOrderStatus: (id, status) => request(`/orders/${id}/status`, { method: "PATCH", body: { status } }),
  analytics: (params) => request(`/analytics${toQuery(params)}`),
  adminSales: (status) => request(`/admin/sales${toQuery({ status })}`),
};
