// This API helper calls only Study Section backend routes under /api/study.
const BASE = import.meta.env.VITE_API_URL || "";

// Decodes the user id from the shared JWT payload so ownership checks match topic.author._id.
function decodeTokenId(token) {
  try {
    const part = String(token || "").split(".")[1];
    if (!part) return "";
    const base64 = part.replace(/-/g, "+").replace(/_/g, "/");
    const payload = JSON.parse(atob(base64));
    return String(payload.id || payload._id || "");
  } catch {
    return "";
  }
}

// Reads the shared CampusConnect login state from sessionStorage.
export function getStudyAuth() {
  try {
    const stored = JSON.parse(sessionStorage.getItem("campusconnect-auth") || "{}");
    if (stored.user && !stored.user.id && !stored.user._id && stored.token) {
      stored.user = { ...stored.user, id: decodeTokenId(stored.token) };
    }
    return stored;
  } catch {
    return {};
  }
}

// Clears the shared login state on logout.
export function clearStudyAuth() {
  sessionStorage.removeItem("campusconnect-auth");
}

// Builds a URL query string from an object of filter parameters.
function buildQuery(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === "") return;
    if (Array.isArray(value) && value.length === 0) return;
    qs.set(key, Array.isArray(value) ? value.join(",") : value);
  });
  const text = qs.toString();
  return text ? `?${text}` : "";
}

// Sends an authenticated JSON request to /api/study.
async function request(method, path, { body, params } = {}) {
  const auth = getStudyAuth();
  let res;
  try {
    res = await fetch(`${BASE}/api/study${path}${buildQuery(params)}`, {
      method,
      headers: {
        Accept: "application/json",
        ...(body !== undefined && { "Content-Type": "application/json" }),
        ...(auth.token && { Authorization: `Bearer ${auth.token}` }),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error("Cannot reach the CampusConnect server.");
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || `Request failed (${res.status})`);
  return data;
}

export const studyApi = {
  topics: (params) => request("GET", "/topics", { params }),
  topic: (id) => request("GET", `/topics/${id}`),
  createTopic: (body) => request("POST", "/topics", { body }),
  updateTopic: (id, body) => request("PUT", `/topics/${id}`, { body }),
  deleteTopic: (id) => request("DELETE", `/topics/${id}`),
  similar: (q) => request("GET", "/topics/similar", { params: { q } }),
  resolved: (params) => request("GET", "/topics/resolved", { params }),
  myTopics: (params) => request("GET", "/topics/mine", { params }),
  bookmarks: () => request("GET", "/topics/bookmarks"),
  toggleBookmark: (id) => request("POST", `/topics/${id}/bookmark`),

  apply: (id, message) => request("POST", `/topics/${id}/apply`, { body: { message } }),
  applicants: (id) => request("GET", `/topics/${id}/applicants`),
  selectApplicant: (id, appId) => request("PATCH", `/topics/${id}/applicants/${appId}/select`),

  quotes: (id) => request("GET", `/topics/${id}/quotes`),
  submitQuote: (id, body) => request("POST", `/topics/${id}/quotes`, { body }),
  acceptQuote: (id, quoteId) => request("PATCH", `/topics/${id}/quotes/${quoteId}/accept`),
  fundTopic: (id, phone) => request("POST", `/topics/${id}/fund`, { body: { phone } }),
  deliverTopic: (id) => request("PATCH", `/topics/${id}/deliver`),
  confirmDelivery: (id) => request("PATCH", `/topics/${id}/confirm-delivery`),
  raiseDispute: (id, body) => request("POST", `/topics/${id}/disputes`, { body }),
  disputes: (params) => request("GET", "/disputes", { params }),
  resolveDispute: (id, body) => request("PATCH", `/disputes/${id}/resolve`, { body }),
  requestConsultation: (body) => request("POST", "/consultations", { body }),
  consultations: (params) => request("GET", "/consultations", { params }),
  respondConsultation: (id, action) => request("PATCH", `/consultations/${id}/respond`, { body: { action } }),
  consultationMessages: (id) => request("GET", `/consultations/${id}/messages`),
  sendConsultationMessage: (id, body) => request("POST", `/consultations/${id}/messages`, { body: { body } }),
  availability: (params) => request("GET", "/availability", { params }),
  saveAvailability: (slots) => request("PUT", "/availability", { body: { slots } }),
  bookings: (params) => request("GET", "/bookings", { params }),
  createBooking: (body) => request("POST", "/bookings", { body }),
  rescheduleBooking: (id, body) => request("PATCH", `/bookings/${id}/reschedule`, { body }),
  cancelBooking: (id) => request("PATCH", `/bookings/${id}/cancel`),
  notifications: (params) => request("GET", "/notifications", { params }),
  markNotificationRead: (id) => request("PATCH", `/notifications/${id}/read`),
  markAllNotificationsRead: () => request("PATCH", "/notifications/read-all"),
  notificationPrefs: () => request("GET", "/notifications/preferences"),
  saveNotificationPrefs: (body) => request("PUT", "/notifications/preferences", { body }),
  notificationLogs: (params) => request("GET", "/notifications/logs", { params }),
  wallet: () => request("GET", "/wallet"),
  adminCommission: () => request("GET", "/admin/commission"),
  updateAdminCommission: (commissionPercent) => request("PUT", "/admin/commission", { body: { commissionPercent } }),

  claimTopic: (id) => request("POST", `/topics/${id}/claim`),
  answers: (id, sort) => request("GET", `/topics/${id}/answers`, { params: { sort } }),
  postAnswer: (id, body) => request("POST", `/topics/${id}/answers`, { body }),
  updateAnswer: (answerId, body) => request("PUT", `/answers/${answerId}`, { body }),
  deleteAnswer: (answerId) => request("DELETE", `/answers/${answerId}`),
  toggleUpvote: (answerId) => request("POST", `/answers/${answerId}/upvote`),
  markBestAnswer: (answerId) => request("PATCH", `/answers/${answerId}/best`),

  rateExchange: (topicId, body) => request("POST", `/topics/${topicId}/ratings`, { body }),
  topicRatings: (topicId) => request("GET", `/topics/${topicId}/ratings`),
  trust: (userId) => request("GET", `/users/${userId}/trust`),
  userRatings: (userId) => request("GET", `/users/${userId}/ratings`),

  resources: (params) => request("GET", "/resources", { params }),
  addResource: (body) => request("POST", "/resources", { body }),
  deleteResource: (id) => request("DELETE", `/resources/${id}`),
};
