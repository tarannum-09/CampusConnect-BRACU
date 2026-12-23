// ==========================================
// CAMPUSCONNECT SHARED API
// Authentication + Business Module 1 + Module 2
// ==========================================

const RAW_BASE = String(
  import.meta.env.VITE_API_URL || ""
).replace(/\/+$/, "");

const API_BASE = RAW_BASE
  ? (/\/api$/i.test(RAW_BASE) ? RAW_BASE : `${RAW_BASE}/api`)
  : "/api";

const AUTH_KEY = "campusconnect-auth";

// ==========================================
// AUTH STORAGE
// ==========================================

try {
  localStorage.removeItem(AUTH_KEY);
} catch (error) {
  console.error("Could not clear previous login storage.", error);
}

export function getAuth() {
  try {
    const stored = sessionStorage.getItem(AUTH_KEY);

    if (!stored) return {};

    const parsed = JSON.parse(stored);

    if (typeof parsed === "string") {
      return { token: parsed };
    }

    return parsed || {};
  } catch {
    return {};
  }
}

export function saveAuth(data) {
  try {
    const value =
      typeof data === "string"
        ? { token: data }
        : data;

    sessionStorage.setItem(
      AUTH_KEY,
      JSON.stringify(value || {})
    );
  } catch (error) {
    console.error("Could not save authentication.", error);
    throw error;
  }
}

export function clearAuth() {
  try {
    sessionStorage.removeItem(AUTH_KEY);
  } catch (error) {
    console.error("Could not clear authentication.", error);
  }
}

// ==========================================
// QUERY STRING HELPER
// ==========================================

function makeQuery(params = {}) {
  if (typeof params === "string") {
    const value = params.replace(/^\?/, "");
    return value ? `?${value}` : "";
  }

  const query = new URLSearchParams();

  Object.entries(params || {}).forEach(([key, value]) => {
    if (
      value !== undefined &&
      value !== null &&
      value !== ""
    ) {
      query.set(key, String(value));
    }
  });

  const result = query.toString();

  return result ? `?${result}` : "";
}

// ==========================================
// COMMON REQUEST FUNCTION
// ==========================================

async function request(path, options = {}) {
  const auth = getAuth();

  const token =
    auth?.token ||
    auth?.accessToken ||
    auth?.jwt ||
    "";

  const headers = {
    Accept: "application/json",
    ...(options.headers || {}),
  };

  if (token && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`;
  }

  let body = options.body;

  const isFormData =
    typeof FormData !== "undefined" &&
    body instanceof FormData;

  if (
    body !== undefined &&
    body !== null &&
    !isFormData &&
    typeof body !== "string"
  ) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(body);
  } else if (
    typeof body === "string" &&
    !isFormData &&
    !headers["Content-Type"]
  ) {
    headers["Content-Type"] = "application/json";
  }

  let response;

  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
      body,
      credentials: options.credentials || "include",
    });
  } catch (error) {
    throw new Error(
      "Cannot reach the CampusConnect server. Check whether the backend is running."
    );
  }

  const raw = await response.text();

  let data = {};

  if (raw) {
    try {
      data = JSON.parse(raw);
    } catch {
      throw new Error(
        `Server returned an invalid response (${response.status}).`
      );
    }
  }

  if (!response.ok) {
    throw new Error(
      data.message ||
      data.error ||
      `Request failed (${response.status}).`
    );
  }

  return data;
}

// ==========================================
// AUTHENTICATION METHODS
// ==========================================

const requestCode = (body) =>
  request("/auth/request-code", {
    method: "POST",
    body,
  });

const verifyCode = (body) =>
  request("/auth/verify-code", {
    method: "POST",
    body,
  });

const demoLogin = (body) =>
  request("/auth/demo-login", {
    method: "POST",
    body,
  });

const registerAdmin = (body) =>
  request("/auth/register/admin", {
    method: "POST",
    body,
  });

const login = (body) =>
  request("/auth/login", {
    method: "POST",
    body,
  });

const pendingAdmins = () =>
  request("/auth/admins/pending");

const getKdOrders = () =>
  request("/khabar-dabar/orders");

const getStudyTopics = (params = {}) =>
  request(`/study/topics${makeQuery(params)}`);

const getStudyAdminSales = (params = {}) =>
  request(`/study/admin/sales${makeQuery(params)}`);

const getMatesAdminPosts = () =>
  request(`/mates-mobility/posts${makeQuery({ scope: "admin" })}`);

const getMatesReports = () =>
  request("/mates-mobility/reports");

const resolveMatesReport = (id, body) =>
  request(`/mates-mobility/reports/${encodeURIComponent(id)}/resolve`, {
    method: "PATCH",
    body,
  });

const approveAdmin = (id) =>
  request(`/auth/admins/${encodeURIComponent(id)}/approve`, {
    method: "PATCH",
  });

const rejectAdmin = (id) =>
  request(`/auth/admins/${encodeURIComponent(id)}/reject`, {
    method: "PATCH",
  });

// ==========================================
// MODULE 1: BUSINESS PROFILES
// ==========================================

const createBusinessProfile = (body) =>
  request("/business", {
    method: "POST",
    body,
  });

const getMyBusinessProfiles = () =>
  request("/business/my");

const updateBusinessProfile = (id, body) =>
  request(`/business/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body,
  });

const deleteBusinessProfile = (id) =>
  request(`/business/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });

const getPublicBusinesses = (params = {}) =>
  request(`/business/public${makeQuery(params)}`);

const getPendingBusinesses = () =>
  request("/business/admin/pending");

const approveBusiness = (id) =>
  request(`/business/admin/${encodeURIComponent(id)}/approve`, {
    method: "PATCH",
  });

const rejectBusiness = (id, rejectionReason) =>
  request(`/business/admin/${encodeURIComponent(id)}/reject`, {
    method: "PATCH",
    body: { rejectionReason },
  });

// ==========================================
// MODULE 1: PRODUCTS & SERVICES
// ==========================================

const createProduct = (businessId, body) =>
  request(`/business/${encodeURIComponent(businessId)}/products`, {
    method: "POST",
    body,
  });

const getMyProducts = (businessId) =>
  request(`/business/${encodeURIComponent(businessId)}/products`);

const getBusinessAdminSales = (params = {}) =>
  request(`/business/admin/sales${makeQuery(params)}`);

const getPublicProducts = (params = {}) =>
  request(`/business/products${makeQuery(params)}`);

const getPublicBusinessProducts = (businessId) =>
  request(
    `/business/public/${encodeURIComponent(businessId)}/products`
  );

const updateProduct = (id, body) =>
  request(`/business/products/${encodeURIComponent(id)}`, {
    method: "PUT",
    body,
  });

const patchProduct = (id, body) =>
  request(`/business/products/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body,
  });

const updateProductAvailability = (id, available) =>
  request(
    `/business/products/${encodeURIComponent(id)}/availability`,
    {
      method: "PATCH",
      body: { available },
    }
  );

const deleteProduct = (id) =>
  request(`/business/products/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });

// ==========================================
// MODULE 2: BUSINESS DISCOVERY
// ==========================================

const discoverBusinesses = (params = {}) =>
  request(`/business/discover/businesses${makeQuery(params)}`);

const discoverProducts = (params = {}) =>
  request(`/business/discover/products${makeQuery(params)}`);

// ==========================================
// MODULE 2: INQUIRY SYSTEM
// ==========================================

const createInquiry = (body) =>
  request("/business/inquiries", {
    method: "POST",
    body,
  });

const getMyInquiries = () =>
  request("/business/inquiries/my");

const getOwnerInquiries = () =>
  request("/business/inquiries/inbox");

const getInquiryThread = (id) =>
  request(`/business/inquiries/${encodeURIComponent(id)}`);

const replyToInquiry = (id, body) =>
  request(
    `/business/inquiries/${encodeURIComponent(id)}/replies`,
    {
      method: "POST",
      body,
    }
  );

const closeInquiry = (id) =>
  request(
    `/business/inquiries/${encodeURIComponent(id)}/close`,
    {
      method: "PATCH",
    }
  );

// ==========================================
// MODULE 2: REVIEWS & RATINGS
// ==========================================

const createReview = (body) =>
  request("/business/reviews", {
    method: "POST",
    body,
  });

const getBusinessReviews = (businessId) =>
  request(
    `/business/reviews/business/${encodeURIComponent(businessId)}`
  );

const getMyReviews = () =>
  request("/business/reviews/my");

// ==========================================
// EXPORT ALL METHODS
// ==========================================

export const authApi = {
  // Authentication
  requestCode,
  verifyCode,
  demoLogin,
  registerAdmin,
  login,
  pendingAdmins,
  getKdOrders,
  getStudyTopics,
  getStudyAdminSales,
  getBusinessAdminSales,
  getMatesAdminPosts,
  getMatesReports,
  resolveMatesReport,
  approveAdmin,
  rejectAdmin,

  // Storage
  getAuth,
  saveAuth,
  clearAuth,

  // Business
  createBusinessProfile,
  getMyBusinessProfiles,
  getMyBusinesses: getMyBusinessProfiles,
  updateBusinessProfile,
  deleteBusinessProfile,
  getPublicBusinesses,
  getPendingBusinesses,
  pendingBusinesses: getPendingBusinesses,

  // Admin business approval
  approveBusiness,
  rejectBusiness,

  // Products
  createProduct,
  getMyProducts,
  getPublicProducts,
  getPublicBusinessProducts,
  updateProduct,
  patchProduct,
  updateProductAvailability,
  deleteProduct,

  // Discovery
  discoverBusinesses,
  discoverProducts,

  // Inquiries
  createInquiry,
  getMyInquiries,
  getOwnerInquiries,
  getInquiryThread,
  replyToInquiry,
  closeInquiry,

  // Reviews
  createReview,
  getBusinessReviews,
  getMyReviews,
};

export default authApi;

