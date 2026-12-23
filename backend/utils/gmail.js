// Sends Business Section emails.
// First choice: the Gmail API with an OAuth2 refresh token (GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET,
// GMAIL_REFRESH_TOKEN, GMAIL_USER). If those are not set, it uses the same SMTP settings as the
// student verification email (EMAIL_HOST, EMAIL_PORT, EMAIL_USER, EMAIL_PASS, EMAIL_FROM).
import nodemailer from "nodemailer";

// Gmail API needs the whole email encoded as base64url.
function base64Url(value) {
  return Buffer.from(value, "utf8").toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

// True when all four Gmail API settings are filled in.
function hasGmailApiSettings() {
  const { GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET, GMAIL_REFRESH_TOKEN, GMAIL_USER } = process.env;
  return Boolean(GMAIL_CLIENT_ID && GMAIL_CLIENT_SECRET && GMAIL_REFRESH_TOKEN && GMAIL_USER);
}

// Swap the refresh token for a short-lived access token (Google OAuth2).
async function getAccessToken() {
  const { GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET, GMAIL_REFRESH_TOKEN } = process.env;
  const body = new URLSearchParams({ client_id: GMAIL_CLIENT_ID, client_secret: GMAIL_CLIENT_SECRET, refresh_token: GMAIL_REFRESH_TOKEN, grant_type: "refresh_token" });
  const response = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body });
  const data = await response.json();
  if (!response.ok || !data.access_token) throw new Error(data.error_description || data.error || "Could not obtain Gmail API access token");
  return data.access_token;
}

// Send one email through the Gmail API.
async function sendWithGmailApi({ to, subject, text }) {
  const accessToken = await getAccessToken();
  const encodedSubject = `=?UTF-8?B?${Buffer.from(subject, "utf8").toString("base64")}?=`;
  const mime = [`From: ${process.env.GMAIL_USER}`, `To: ${to}`, `Subject: ${encodedSubject}`, "MIME-Version: 1.0", "Content-Type: text/plain; charset=UTF-8", "", text].join("\r\n");
  const response = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({ raw: base64Url(mime) }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error?.message || `Gmail API request failed (${response.status})`);
  return data;
}

// Send one email through the app's SMTP settings (same as the verification email).
async function sendWithSmtp({ to, subject, text }) {
  const { EMAIL_HOST, EMAIL_USER, EMAIL_PASS, EMAIL_FROM } = process.env;
  const port = Number(process.env.EMAIL_PORT);
  if (!EMAIL_HOST || !port || !EMAIL_USER || !EMAIL_PASS || !EMAIL_FROM) {
    throw new Error("No email settings: add the GMAIL_* or EMAIL_* values to backend/.env");
  }
  const transporter = nodemailer.createTransport({ host: EMAIL_HOST, port, secure: port === 465, auth: { user: EMAIL_USER, pass: EMAIL_PASS } });
  return transporter.sendMail({ from: EMAIL_FROM, to, subject, text });
}

// Business Section email entry point used by sendEmailSafely.
export async function sendBusinessEmail({ to, subject, text }) {
  if (hasGmailApiSettings()) return sendWithGmailApi({ to, subject, text });
  return sendWithSmtp({ to, subject, text });
}
