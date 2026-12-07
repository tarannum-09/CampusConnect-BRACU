// This helper calls only the Mates & Mobility API routes under /api/mates-mobility.
const BASE = import.meta.env.VITE_API_URL || "";

// This function reads the shared CampusConnect login token from session storage.
function getToken() {
  try {
    const stored = JSON.parse(sessionStorage.getItem("campusconnect-auth") || "{}");
    return stored.token || "";
  } catch {
    return "";
  }
}

// This function sends a JSON request to the Mates & Mobility backend with the auth token.
async function request(path, { method = "GET", body } = {}) {
  let res;
  try {
    res = await fetch(`${BASE}/api${path}`, {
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

// This function converts a filter object into a clean URL query string.
function toQuery(params = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") query.set(key, value);
  });
  const text = query.toString();
  return text ? `?${text}` : "";
}

export const mmApi = {
  areas: () => request("/mates-mobility/areas"),
  getProfile: () => request("/mates-mobility/profile"),
  saveProfile: (body) => request("/mates-mobility/profile", { method: "PUT", body }),
  getPublicProfile: (userId) => request(`/mates-mobility/profiles/${userId}`),

  posts: (params) => request(`/mates-mobility/posts${toQuery(params)}`),
  post: (id) => request(`/mates-mobility/posts/${id}`),
  createPost: (body) => request("/mates-mobility/posts", { method: "POST", body }),
  updatePost: (id, body) => request(`/mates-mobility/posts/${id}`, { method: "PUT", body }),
  closePost: (id) => request(`/mates-mobility/posts/${id}/close`, { method: "PATCH" }),
  deletePost: (id) => request(`/mates-mobility/posts/${id}`, { method: "DELETE" }),
  completePost: (id) => request(`/mates-mobility/posts/${id}/complete`, { method: "PATCH" }),
  confirmParticipation: (id) => request(`/mates-mobility/posts/${id}/confirm-participation`, { method: "PATCH" }),

  sendJoinRequest: (postId, message) => request(`/mates-mobility/posts/${postId}/join-requests`, { method: "POST", body: { message } }),
  postJoinRequests: (postId) => request(`/mates-mobility/posts/${postId}/join-requests`),
  myJoinRequests: () => request("/mates-mobility/join-requests/mine"),
  respondJoinRequest: (id, action) => request(`/mates-mobility/join-requests/${id}/respond`, { method: "PATCH", body: { action } }),

  messages: (postId) => request(`/mates-mobility/posts/${postId}/messages`),
  sendMessage: (postId, text) => request(`/mates-mobility/posts/${postId}/messages`, { method: "POST", body: { text } }),

  ratings: (postId) => request(`/mates-mobility/posts/${postId}/ratings`),
  rateParticipant: (postId, body) => request(`/mates-mobility/posts/${postId}/ratings`, { method: "POST", body }),

  reports: () => request("/mates-mobility/reports"),
  createReport: (body) => request("/mates-mobility/reports", { method: "POST", body }),
  resolveReport: (id, body) => request(`/mates-mobility/reports/${id}/resolve`, { method: "PATCH", body }),

  notifications: () => request("/mates-mobility/notifications"),
  markRead: (id) => request(`/mates-mobility/notifications/${id}/read`, { method: "PATCH" }),
  markAllRead: () => request("/mates-mobility/notifications/read-all", { method: "PATCH" }),
};
