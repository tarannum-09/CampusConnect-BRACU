// This helper calls the shared CampusConnect authentication and admin verification APIs.
const BASE = import.meta.env.VITE_API_URL || "";
const AUTH_KEY = "campusconnect-auth";

try {
  localStorage.removeItem(AUTH_KEY);
} catch (error) {
  console.error("Could not clear the previous shared login", error);
}

export function getAuth() {
  try {
    return JSON.parse(sessionStorage.getItem(AUTH_KEY) || "{}");
  } catch {
    return {};
  }
}

export function saveAuth(data) {
  sessionStorage.setItem(AUTH_KEY, JSON.stringify(data));
}

export function clearAuth() {
  sessionStorage.removeItem(AUTH_KEY);
}

async function request(path, options = {}) {
  const auth = getAuth();
  let response;
  try {
    response = await fetch(`${BASE}/api${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(auth.token && { Authorization: `Bearer ${auth.token}` }),
        ...(options.headers || {}),
      },
    });
  } catch {
    throw new Error("Cannot reach the CampusConnect server.");
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "Something went wrong");
  return data;
}

export const authApi = {
  requestCode: (body) => request("/auth/request-code", { method: "POST", body: JSON.stringify(body) }),
  verifyCode: (body) => request("/auth/verify-code", { method: "POST", body: JSON.stringify(body) }),
  demoLogin: (body) => request("/auth/demo-login", { method: "POST", body: JSON.stringify(body) }),
  registerAdmin: (body) => request("/auth/register/admin", { method: "POST", body: JSON.stringify(body) }),
  login: (body) => request("/auth/login", { method: "POST", body: JSON.stringify(body) }),
  pendingAdmins: () => request("/auth/admins/pending"),
  approveAdmin: (id) => request(`/auth/admins/${id}/approve`, { method: "PATCH" }),
  rejectAdmin: (id) => request(`/auth/admins/${id}/reject`, { method: "PATCH" }),
  
};
