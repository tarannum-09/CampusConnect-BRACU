// This controller starts SSLCOMMERZ hosted escrow funding for Assigned Paid topics (matching KD's gateway flow).
import { randomBytes } from "node:crypto";
import { getStudyPaymentSettings } from "../../config/study/payment-settings.js";
import { StEscrow } from "../../models/study/escrow.model.js";
import { StTopic } from "../../models/study/topic.model.js";

// ===== FEATURE: Study Section SSLCOMMERZ escrow checkout - START =====
// Normalizes a mobile number and checks for 10 to 15 digits.
export function normalizeStudyPhone(phone) {
  if (typeof phone !== "string") return "";
  const cleaned = phone.trim().replace(/[\s().\-\u2010-\u2015\u2212]/g, "");
  return /^\+?\d{10,15}$/.test(cleaned) ? cleaned : "";
}

// Builds the URLSearchParams payload sent to the SSLCOMMERZ hosted gateway.
function buildGatewayPayload(escrow, topic, seeker, phone, settings) {
  return new URLSearchParams({
    store_id: settings.storeId,
    store_passwd: settings.storePassword,
    total_amount: Number(escrow.amount).toFixed(2),
    currency: "BDT",
    tran_id: escrow.tranId,
    success_url: settings.callbacks.success,
    fail_url: settings.callbacks.fail,
    cancel_url: settings.callbacks.cancel,
    ipn_url: settings.callbacks.ipn,
    cus_name: seeker.name || "CampusConnect Student",
    cus_email: seeker.email,
    cus_add1: "BRAC University",
    cus_city: "Dhaka",
    cus_postcode: "1212",
    cus_country: "Bangladesh",
    cus_phone: phone,
    shipping_method: "NO",
    product_name: `Study Request: ${topic.title}`.slice(0, 255),
    product_category: "Education",
    product_profile: "non-physical-goods",
    num_of_item: "1",
  });
}

// Calls SSLCOMMERZ gwprocess/v4/api.php and checks the returned hosted checkout URL.
async function getGatewayUrl(escrow, topic, seeker, phone, settings) {
  const payload = buildGatewayPayload(escrow, topic, seeker, phone, settings);
  let response;
  try {
    response = await fetch(`${settings.gatewayBase}/gwprocess/v4/api.php`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: payload,
    });
  } catch {
    return { error: "Could not reach the SSLCOMMERZ sandbox" };
  }
  if (!response.ok) return { error: "SSLCOMMERZ sandbox could not start checkout" };

  const gateway = await response.json().catch(() => null);
  if (!gateway) return { error: "SSLCOMMERZ returned an unreadable checkout response" };

  let gatewayUrl;
  try {
    gatewayUrl = new URL(gateway.GatewayPageURL);
  } catch {
    return { error: gateway.failedreason || "SSLCOMMERZ did not return a checkout URL" };
  }
  const expectedHost = new URL(settings.gatewayBase).hostname;
  if (gateway.status !== "SUCCESS" || gatewayUrl.protocol !== "https:" || gatewayUrl.hostname !== expectedHost) {
    return { error: gateway.failedreason || "SSLCOMMERZ sandbox did not create checkout" };
  }
  return { gatewayUrl: gatewayUrl.toString() };
}

// POST /api/study/topics/:id/fund - validates seeker & topic and starts hosted SSLCOMMERZ checkout.
export async function fundTopicEscrow(req, res) {
  const phone = normalizeStudyPhone(req.body?.phone);
  if (!phone) return res.status(400).json({ message: "Enter a mobile number with 10-15 digits" });
  if (!req.user?.email) return res.status(401).json({ message: "Your login session has no email. Sign in again." });

  const settings = getStudyPaymentSettings();
  if (settings.error) return res.status(503).json({ message: settings.error });

  const topic = await StTopic.findById(req.params.id);
  if (!topic) return res.status(404).json({ message: "Topic not found" });
  if (String(topic.author) !== String(req.user.id)) return res.status(403).json({ message: "Only the topic poster can fund escrow" });
  if (topic.requestType !== "Paid") return res.status(400).json({ message: "Only Paid topics require escrow funding" });
  if (topic.status !== "Assigned") return res.status(409).json({ message: `Topic must be Assigned before funding (currently ${topic.status})` });

  const helperId = topic.selectedHelpers?.[0];
  const amount = Number(topic.agreedPrice || topic.budget || 0);
  if (!helperId || !(amount > 0)) return res.status(400).json({ message: "Accepted quote details are missing for this topic" });

  const escrow = await StEscrow.create({
    topic: topic._id,
    seeker: req.user.id,
    helper: helperId,
    amount,
    tranId: `ST${randomBytes(10).toString("hex")}`,
    paymentStatus: "pending",
  });

  const result = await getGatewayUrl(escrow, topic, req.user, phone, settings);
  if (result.error) {
    await StEscrow.findByIdAndUpdate(escrow.id, { paymentStatus: "failed" });
    return res.status(502).json({ message: result.error });
  }
  res.status(201).json({ escrowId: escrow.id, tranId: escrow.tranId, gatewayUrl: result.gatewayUrl });
}
// ===== FEATURE: Study Section SSLCOMMERZ escrow checkout - END =====
