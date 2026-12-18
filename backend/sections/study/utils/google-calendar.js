// This helper syncs Study Section bookings with Google Calendar REST API using ST_GOOGLE_* env vars.
const CALENDAR_BASE = "https://www.googleapis.com/calendar/v3";
const TOKEN_URL = "https://oauth2.googleapis.com/token";

// ===== FEATURE: Study Section Google Calendar integration (FN 4.2 & NFN 11) - START =====
// Reads ST_GOOGLE_* configuration from environment variables.
export function getGoogleCalendarConfig() {
  const calendarId = process.env.ST_GOOGLE_CALENDAR_ID || "primary";
  const accessToken = process.env.ST_GOOGLE_ACCESS_TOKEN || "";
  const clientId = process.env.ST_GOOGLE_CLIENT_ID || "";
  const clientSecret = process.env.ST_GOOGLE_CLIENT_SECRET || "";
  const refreshToken = process.env.ST_GOOGLE_REFRESH_TOKEN || "";
  const timeZone = process.env.ST_GOOGLE_TIMEZONE || "Asia/Dhaka";
  const configured = Boolean(accessToken || (clientId && clientSecret && refreshToken));
  return { configured, calendarId, accessToken, clientId, clientSecret, refreshToken, timeZone };
}

// Returns a usable Google OAuth bearer token via env token or refresh-token exchange.
async function getAccessToken(config, fetchImpl = fetch) {
  if (config.accessToken) return config.accessToken;
  const body = new URLSearchParams({
    client_id: config.clientId,
    client_secret: config.clientSecret,
    refresh_token: config.refreshToken,
    grant_type: "refresh_token",
  });
  const res = await fetchImpl(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  if (!res.ok) return "";
  const data = await res.json().catch(() => ({}));
  return typeof data.access_token === "string" ? data.access_token : "";
}

// Builds the Google Calendar event payload with Google Meet request and both attendees.
function buildEventPayload({ summary, description, startAt, endAt, attendeeEmails, timeZone }) {
  const attendees = attendeeEmails.filter(Boolean).map((email) => ({ email }));
  return {
    summary: summary || "CampusConnect Study Consultation",
    description: description || "Private academic consultation booked via CampusConnect Study Section.",
    start: { dateTime: new Date(startAt).toISOString(), timeZone },
    end: { dateTime: new Date(endAt).toISOString(), timeZone },
    attendees,
    conferenceData: {
      createRequest: {
        requestId: `st-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        conferenceSolutionKey: { type: "hangoutsMeet" },
      },
    },
  };
}

// Creates a Google Calendar event with a meeting link, or returns a graceful skipped fallback.
export async function createCalendarEvent(details, fetchImpl = fetch) {
  const config = getGoogleCalendarConfig();
  if (!config.configured) return { calendarStatus: "skipped", calendarEventId: "", meetingLink: "" };
  try {
    const token = await getAccessToken(config, fetchImpl);
    if (!token) return { calendarStatus: "failed", calendarEventId: "", meetingLink: "" };
    const url = `${CALENDAR_BASE}/calendars/${encodeURIComponent(config.calendarId)}/events?conferenceDataVersion=1&sendUpdates=all`;
    const res = await fetchImpl(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(buildEventPayload({ ...details, timeZone: config.timeZone })),
    });
    if (!res.ok) return { calendarStatus: "failed", calendarEventId: "", meetingLink: "" };
    const event = await res.json().catch(() => ({}));
    const meetingLink = event.hangoutLink || event.conferenceData?.entryPoints?.find((p) => p.entryPointType === "video")?.uri || "";
    return { calendarStatus: "synced", calendarEventId: event.id || "", meetingLink };
  } catch {
    return { calendarStatus: "failed", calendarEventId: "", meetingLink: "" };
  }
}

// Updates start and end times of an existing Google Calendar event on reschedule.
export async function updateCalendarEvent(eventId, { startAt, endAt }, fetchImpl = fetch) {
  const config = getGoogleCalendarConfig();
  if (!config.configured || !eventId) return { calendarStatus: config.configured ? "skipped" : "skipped" };
  try {
    const token = await getAccessToken(config, fetchImpl);
    if (!token) return { calendarStatus: "failed" };
    const url = `${CALENDAR_BASE}/calendars/${encodeURIComponent(config.calendarId)}/events/${encodeURIComponent(eventId)}?sendUpdates=all`;
    const res = await fetchImpl(url, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        start: { dateTime: new Date(startAt).toISOString(), timeZone: config.timeZone },
        end: { dateTime: new Date(endAt).toISOString(), timeZone: config.timeZone },
      }),
    });
    return { calendarStatus: res.ok ? "synced" : "failed" };
  } catch {
    return { calendarStatus: "failed" };
  }
}

// Deletes a Google Calendar event when a consultation booking is cancelled.
export async function deleteCalendarEvent(eventId, fetchImpl = fetch) {
  const config = getGoogleCalendarConfig();
  if (!config.configured || !eventId) return { calendarStatus: "skipped" };
  try {
    const token = await getAccessToken(config, fetchImpl);
    if (!token) return { calendarStatus: "failed" };
    const url = `${CALENDAR_BASE}/calendars/${encodeURIComponent(config.calendarId)}/events/${encodeURIComponent(eventId)}?sendUpdates=all`;
    const res = await fetchImpl(url, { method: "DELETE", headers: { Authorization: `Bearer ${token}` } });
    return { calendarStatus: res.ok || res.status === 404 ? "synced" : "failed" };
  } catch {
    return { calendarStatus: "failed" };
  }
}
// ===== FEATURE: Study Section Google Calendar integration (FN 4.2 & NFN 11) - END =====
