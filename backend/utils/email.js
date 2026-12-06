// This helper sends student verification codes through the configured SMTP server.
// ===== FEATURE: Student verification email - START =====
import nodemailer from "nodemailer";

// This function emails a short-lived verification code without exposing SMTP settings.
export async function sendVerificationCode(email, code) {
  const host = process.env.EMAIL_HOST;
  const port = Number(process.env.EMAIL_PORT);
  const user = process.env.EMAIL_USER;
  const password = process.env.EMAIL_PASS;
  const from = process.env.EMAIL_FROM;

  if (!host || !Number.isInteger(port) || port < 1 || port > 65535 || !user || !password || !from) {
    throw new Error("SMTP settings are incomplete");
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass: password },
  });

  await transporter.sendMail({
    from,
    to: email,
    subject: "CampusConnect verification code",
    text: `Your CampusConnect verification code is ${code}. It expires in 10 minutes.`,
  });
}
// ===== FEATURE: Student verification email - END =====
