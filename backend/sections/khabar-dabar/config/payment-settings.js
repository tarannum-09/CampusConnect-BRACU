// This file builds safe SSLCOMMERZ callback and student return URLs from environment settings.

// ===== FEATURE: KD SSLCOMMERZ settings and return URLs - START =====
// This function checks the variables and callback URLs needed for sandbox payment.
export function getPaymentSettings() {
  const storeId = process.env.KD_SSLCOMMERZ_STORE_ID;
  const storePassword = process.env.KD_SSLCOMMERZ_STORE_PASSWORD;
  const apiUrl = process.env.KD_PUBLIC_API_URL;
  const clientOrigin = process.env.CLIENT_ORIGIN;
  if (!storeId || !storePassword || !apiUrl || !clientOrigin) {
    return { error: "Set the KD SSLCOMMERZ credentials, KD_PUBLIC_API_URL, and CLIENT_ORIGIN in backend/.env" };
  }
  let api;
  let client;
  try {
    api = new URL(apiUrl);
    client = new URL(clientOrigin);
  } catch {
    return { error: "KD_PUBLIC_API_URL and CLIENT_ORIGIN must be valid URLs" };
  }
  if (api.protocol !== "https:" || api.hostname === "localhost") {
    return { error: "KD_PUBLIC_API_URL must be an externally reachable HTTPS address" };
  }
  return { storeId, storePassword, apiUrl: api.origin, clientOrigin: client.origin };
}

// This function builds the URL that returns the student to Khabar Dabar.
export function returnUrl(clientOrigin, orderId, result) {
  const url = new URL("/khabar-dabar", clientOrigin);
  url.hash = orderId ? `/payment-result/${orderId}/${result}` : "/payment";
  return url.toString();
}
// ===== FEATURE: KD SSLCOMMERZ settings and return URLs - END =====
