// This file builds Study Section SSLCOMMERZ sandbox settings from ST_* environment variables.

// ===== FEATURE: Study Section SSLCOMMERZ configuration - START =====
// Reads dedicated ST_SSLCOMMERZ_* and ST_PUBLIC_API_URL variables for Study Section.
export function getStudyPaymentSettings() {
  const storeId = process.env.ST_SSLCOMMERZ_STORE_ID;
  const storePassword = process.env.ST_SSLCOMMERZ_STORE_PASSWORD;
  const apiUrl = process.env.ST_PUBLIC_API_URL;
  const clientOrigin = process.env.CLIENT_ORIGIN;
  const isLive = process.env.ST_SSLC_LIVE === "true";

  if (!storeId || !storePassword || !apiUrl || !clientOrigin) {
    return { error: "Set ST_SSLCOMMERZ_STORE_ID, ST_SSLCOMMERZ_STORE_PASSWORD, ST_PUBLIC_API_URL, and CLIENT_ORIGIN in backend/.env" };
  }

  let api;
  let client;
  try {
    api = new URL(apiUrl);
    client = new URL(clientOrigin);
  } catch {
    return { error: "ST_PUBLIC_API_URL and CLIENT_ORIGIN must be valid URLs" };
  }

  if (api.protocol !== "https:" || api.hostname === "localhost") {
    return { error: "ST_PUBLIC_API_URL must be an externally reachable HTTPS address" };
  }

  return {
    storeId,
    storePassword,
    isLive,
    gatewayBase: isLive ? "https://securepay.sslcommerz.com" : "https://sandbox.sslcommerz.com",
    apiUrl: api.origin,
    clientOrigin: client.origin,
    callbacks: {
      success: `${api.origin}/api/study/payments/sslcommerz/success`,
      fail: `${api.origin}/api/study/payments/sslcommerz/fail`,
      cancel: `${api.origin}/api/study/payments/sslcommerz/cancel`,
      ipn: `${api.origin}/api/study/payments/sslcommerz/ipn`,
    },
  };
}

// Builds the return URL that sends a student back to Study Section after checkout.
export function studyPaymentReturnUrl(clientOrigin, topicId, result) {
  const url = new URL("/study", clientOrigin);
  url.hash = topicId ? `/topics/${topicId}?payment=${encodeURIComponent(result)}` : "/";
  return url.toString();
}
// ===== FEATURE: Study Section SSLCOMMERZ configuration - END =====
