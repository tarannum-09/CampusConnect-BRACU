
// This controller validates SSLCOMMERZ returns and IPN messages before confirming KD orders.
import { randomBytes } from "node:crypto";
import { STATIONS } from "../../config/khabar-dabar/constants.js";
import { getPaymentSettings, returnUrl } from "../../config/khabar-dabar/payment-settings.js";
import { KdOrder } from "../../models/khabar-dabar/order.model.js";

const VALIDATION_URL = "https://sandbox.sslcommerz.com/validator/api/validationserverAPI.php";

// ===== FEATURE: KD SSLCOMMERZ validation and payment confirmation - START =====
// This function checks that a successful sandbox response matches this exact order.
export function paymentMatchesOrder(order, validationId, payment) {
  if (!payment || typeof payment !== "object") return false;
  const amountMatches = Math.round(Number(payment.amount) * 100) === Math.round(order.totalAmount * 100);
  return ["VALID", "VALIDATED"].includes(payment.status)
    && payment.tran_id === order.paymentTransactionId
    && payment.val_id === validationId
    && payment.currency === "BDT"
    && payment.currency_type === "BDT"
    && amountMatches;
}

// This function checks the gateway transaction directly with the sandbox.
async function validatePayment(order, validationId) {
  if (typeof validationId !== "string" || !validationId) return false;
  const settings = getPaymentSettings();
  if (settings.error) return false;
  const url = new URL(VALIDATION_URL);
  url.search = new URLSearchParams({
    val_id: validationId,
    store_id: settings.storeId,
    store_passwd: settings.storePassword,
    format: "json",
  });
  let payment;
  try {
    const response = await fetch(url);
    if (!response.ok) return false;
    payment = await response.json();
  } catch {
    return false;
  }
  return paymentMatchesOrder(order, validationId, payment);
}

// This function confirms payment once and assigns the pickup pillar and token.
async function confirmPayment(order, validationId) {
  if (order.paymentStatus === "paid") return order.paymentValidationId === validationId;
  const station = STATIONS[Math.floor(Math.random() * STATIONS.length)];
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const pickupToken = attempt === 0
      ? `KD${String(order.orderNumber).padStart(6, "0")}`
      : `KD${randomBytes(4).toString("hex").toUpperCase()}`;
    try {
      const result = await KdOrder.findOneAndUpdate(
        { _id: order.id, paymentStatus: "pending" },
        {
          $set: {
            paymentStatus: "paid",
            paymentValidationId: validationId,
            status: "Confirmed",
            station,
            pickupToken,
          },
        },
        { returnDocument: "after" }
      );
      if (result) return true;
      const savedOrder = await KdOrder.findById(order.id);
      return savedOrder?.paymentStatus === "paid" && savedOrder.paymentValidationId === validationId;
    } catch (error) {
      if (error.code !== 11000) throw error;
    }
  }
  throw new Error("Could not generate a unique pickup token after five attempts");
}

// This function validates a successful browser return before showing a paid result.
export async function paymentSuccess(req, res) {
  const transactionId = req.body.tran_id;
  const validationId = req.body.val_id;
  const order = typeof transactionId === "string"
    ? await KdOrder.findOne({ paymentTransactionId: transactionId })
    : null;
  if (!order || !validationId || !(await validatePayment(order, validationId))) {
    return res.redirect(303, returnUrl(process.env.CLIENT_ORIGIN, order?.id || "", "failed"));
  }
  const confirmed = await confirmPayment(order, validationId);
  return res.redirect(303, returnUrl(process.env.CLIENT_ORIGIN, order.id, confirmed ? "success" : "failed"));
}

// This function returns failed or cancelled checkouts without clearing the student's cart.
export function paymentNotCompleted(result) {
  return async (req, res) => {
    const order = typeof req.body.tran_id === "string"
      ? await KdOrder.findOne({ paymentTransactionId: req.body.tran_id })
      : null;
    return res.redirect(303, returnUrl(process.env.CLIENT_ORIGIN, order?.id || "", result));
  };
}

// This function confirms a payment notification sent directly from SSLCOMMERZ.
export async function paymentNotification(req, res) {
  const order = typeof req.body.tran_id === "string"
    ? await KdOrder.findOne({ paymentTransactionId: req.body.tran_id })
    : null;
  if (!order) return res.status(404).send("Order not found");
  if (!req.body.val_id || !(await validatePayment(order, req.body.val_id))) {
    return res.status(502).send("Payment could not be validated");
  }
  if (!(await confirmPayment(order, req.body.val_id))) return res.status(409).send("Payment confirmation conflict");
  res.status(200).send("OK");
}
// ===== FEATURE: KD SSLCOMMERZ validation and payment confirmation - END =====
