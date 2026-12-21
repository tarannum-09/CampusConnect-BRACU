// This controller starts sandbox payments and confirms orders after SSLCOMMERZ validation.
import { randomBytes } from "node:crypto";
import mongoose from "mongoose";
import { getActiveMealHours, mealAvailabilityMessage, normalizeMealCategory } from "../../config/khabar-dabar/constants.js";
import { getPaymentSettings } from "../../config/khabar-dabar/payment-settings.js";
import { KdFood } from "../../models/khabar-dabar/food.model.js";
import { KdMenuHours } from "../../models/khabar-dabar/menu-hours.model.js";
import { KdOrder, nextKdOrderNumber } from "../../models/khabar-dabar/order.model.js";

const GATEWAY_URL = "https://sandbox.sslcommerz.com/gwprocess/v4/api.php";

// ===== FEATURE: KD order validation and sandbox checkout - START =====
// This function removes common phone formatting and accepts Bangladesh or international numbers.
export function normalizePhone(phone) {
  if (typeof phone !== "string") return "";
  const number = phone.trim().replace(/[\s().\-\u2010-\u2015\u2212]/g, "");
  return /^\+?\d{10,15}$/.test(number) ? number : "";
}

// This function validates the cart using current food data before making a pending order.
async function getOrderItems(items, mealHours, res) {
  if (!Array.isArray(items) || items.length === 0) {
    res.status(400).json({ message: "At least one food item is required" });
    return null;
  }
  const orderItems = [];
  for (const item of items) {
    if (!item || typeof item !== "object") {
      res.status(400).json({ message: "Each order item must include a food ID and quantity" });
      return null;
    }
    const food = mongoose.isValidObjectId(item.foodId) ? await KdFood.findById(item.foodId) : null;
    if (!food) {
      res.status(404).json({ message: `Food item ${item.foodId} not found` });
      return null;
    }
    if (!food.available) {
      res.status(400).json({ message: `${food.name} is currently out of stock` });
      return null;
    }
    const category = normalizeMealCategory(food.category);
    const hours = category
      ? mealHours.find((meal) => normalizeMealCategory(meal.category) === category)
      : undefined;
    if (!hours?.isOpen) {
      res.status(400).json({ message: mealAvailabilityMessage(hours, food) });
      return null;
    }
    const quantity = Number(item.quantity);
    if (!Number.isInteger(quantity) || quantity < 1) {
      res.status(400).json({ message: "Quantity must be a positive integer" });
      return null;
    }
    orderItems.push({ foodId: food.id, name: food.name, price: food.price, quantity });
  }
  return orderItems;
}

// This function starts a sandbox checkout for an already-created pending order.
async function getGatewayUrl(order, studentName, email, phone, settings) {
  const callbacks = `${settings.apiUrl}/api/khabar-dabar/payments/sslcommerz`;
  const payload = new URLSearchParams({
    store_id: settings.storeId,
    store_passwd: settings.storePassword,
    total_amount: order.totalAmount.toFixed(2),
    currency: "BDT",
    tran_id: order.paymentTransactionId,
    success_url: `${callbacks}/success`,
    fail_url: `${callbacks}/fail`,
    cancel_url: `${callbacks}/cancel`,
    ipn_url: `${callbacks}/ipn`,
    cus_name: studentName,
    cus_email: email,
    cus_add1: "BRAC University",
    cus_city: "Dhaka",
    cus_postcode: "1212",
    cus_country: "Bangladesh",
    cus_phone: phone,
    shipping_method: "NO",
    product_name: order.items.map((item) => item.name).join(", ").slice(0, 255),
    product_category: "Food",
    product_profile: "physical-goods",
    num_of_item: String(order.items.reduce((sum, item) => sum + item.quantity, 0)),
  });

  let gatewayResponse;
  try {
    gatewayResponse = await fetch(GATEWAY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: payload,
    });
  } catch {
    await KdOrder.findByIdAndUpdate(order.id, { paymentStatus: "failed" });
    return { error: "Could not reach the SSLCOMMERZ sandbox" };
  }
  if (!gatewayResponse.ok) {
    await KdOrder.findByIdAndUpdate(order.id, { paymentStatus: "failed" });
    return { error: "SSLCOMMERZ sandbox could not start checkout" };
  }
  let gateway;
  try {
    gateway = await gatewayResponse.json();
  } catch {
    await KdOrder.findByIdAndUpdate(order.id, { paymentStatus: "failed" });
    return { error: "SSLCOMMERZ returned an unreadable checkout response" };
  }
  let gatewayUrl;
  try {
    gatewayUrl = new URL(gateway.GatewayPageURL);
  } catch {
    await KdOrder.findByIdAndUpdate(order.id, { paymentStatus: "failed" });
    return { error: gateway.failedreason || "SSLCOMMERZ did not return a checkout URL" };
  }
  if (gateway.status !== "SUCCESS" || gatewayUrl.protocol !== "https:" || gatewayUrl.hostname !== "sandbox.sslcommerz.com") {
    await KdOrder.findByIdAndUpdate(order.id, { paymentStatus: "failed" });
    return { error: gateway.failedreason || "SSLCOMMERZ sandbox did not create checkout" };
  }
  return { gatewayUrl: gatewayUrl.toString() };
}

// This function creates a pending order and returns its hosted sandbox checkout URL.
export async function initiatePayment(req, res) {
  const { studentName, items, pickupDate, pickupTime, phone } = req.body || {};
  const email = typeof req.user?.email === "string" ? req.user.email.trim() : "";
  const normalizedPhone = normalizePhone(phone);
  if (typeof studentName !== "string" || !studentName.trim() || studentName.trim().length > 50) {
    return res.status(400).json({ message: "Enter your name (50 characters or fewer)" });
  }
  if (!pickupDate) return res.status(400).json({ message: "Choose a pickup date" });
  if (!pickupTime) return res.status(400).json({ message: "Choose a pickup time" });
  if (!email) return res.status(401).json({ message: "Your login session has no email. Sign out and sign in again." });
  if (!normalizedPhone) {
    return res.status(400).json({ message: "Enter a mobile number with 10-15 digits; spaces, hyphens, brackets and a country-code + are okay" });
  }
  const settings = getPaymentSettings();
  if (settings.error) return res.status(503).json({ message: settings.error });
  const schedule = await KdMenuHours.findById("daily");
  const mealHours = getActiveMealHours(schedule);
  const orderItems = await getOrderItems(items, mealHours, res);
  if (!orderItems) return;

  const totalCents = orderItems.reduce((sum, item) => sum + Math.round(item.price * 100) * item.quantity, 0);
  const orderNumber = await nextKdOrderNumber();
  const order = await KdOrder.create({
    orderNumber, userId: req.user.id, studentName, items: orderItems, station: "",
    pickupDate, pickupTime, totalAmount: totalCents / 100, status: "Pending Payment",
    paymentMethod: "SSLCommerz", paymentStatus: "pending", paymentTransactionId: `KD${randomBytes(10).toString("hex")}`,
  });
  const result = await getGatewayUrl(order, studentName.trim(), email, normalizedPhone, settings);
  if (result.error) return res.status(502).json({ message: result.error });
  res.status(201).json({ orderId: order.id, gatewayUrl: result.gatewayUrl });
}

export async function retryPayment(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: "Order not found" });
  const phone = normalizePhone(req.body?.phone);
  if (!phone) {
    return res.status(400).json({ message: "Enter a mobile number with 10-15 digits; spaces, hyphens, brackets and a country-code + are okay" });
  }
  const email = typeof req.user?.email === "string" ? req.user.email.trim() : "";
  if (!email) return res.status(401).json({ message: "Your login session has no email. Sign out and sign in again." });

  const settings = getPaymentSettings();
  if (settings.error) return res.status(503).json({ message: settings.error });

  const order = await KdOrder.findOne({
    _id: req.params.id,
    userId: req.user.id,
    status: "Pending Payment",
    paymentStatus: { $in: ["pending", "failed", "cancelled"] },
    paymentSimulated: { $ne: true },
  });
  if (!order) return res.status(404).json({ message: "Unpaid order not found" });

  const paymentTransactionId = `KD${randomBytes(10).toString("hex")}`;
  const retryOrder = await KdOrder.findOneAndUpdate(
    {
      _id: order.id,
      userId: req.user.id,
      status: "Pending Payment",
      paymentTransactionId: order.paymentTransactionId,
      paymentStatus: { $in: ["pending", "failed", "cancelled"] },
      paymentSimulated: { $ne: true },
    },
    {
      $set: { paymentTransactionId, paymentStatus: "pending", status: "Pending Payment" },
      $unset: { paymentValidationId: "" },
    },
    { returnDocument: "after" }
  );
  if (!retryOrder) return res.status(409).json({ message: "This order has changed. Refresh your orders and try again." });

  const result = await getGatewayUrl(retryOrder, retryOrder.studentName, email, phone, settings);
  if (result.error) return res.status(502).json({ message: result.error });
  return res.json({ gatewayUrl: result.gatewayUrl });
}
// ===== FEATURE: KD order validation and sandbox checkout - END =====
