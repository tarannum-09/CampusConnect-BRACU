// Module 3: sales report for the CampusConnect admin and the Business admin.
// Revenue counts only Completed orders; Accepted and Ready orders are "in progress".
import { BzOrder } from "../../models/business/order.model.js";
import { ORDER_STATUSES } from "../../config/business/constants.js";
import { cleanText } from "./helpers.js";

const DHAKA_OFFSET_MS = 6 * 60 * 60 * 1000; // Bangladesh is UTC+6

// Date of an order as "YYYY-MM-DD" in Bangladesh time.
function dhakaDay(date) {
  return new Date(new Date(date).getTime() + DHAKA_OFFSET_MS).toISOString().slice(0, 10);
}

// Round money to 2 decimal places.
function round(value) {
  return Math.round(value * 100) / 100;
}

// ===== FEATURE: Admin sales report - START =====
// Summary of all Business orders, plus the latest orders (optional ?status= filter).
export async function getAdminSales(req, res) {
  const status = cleanText(req.query.status);
  if (status && !ORDER_STATUSES.includes(status)) {
    return res.status(400).json({ message: "Unknown order status" });
  }

  const all = await BzOrder.find().select("status totalAmount createdAt business").lean();
  const today = dhakaDay(new Date());
  const month = today.slice(0, 7);
  const summary = {
    completedCount: 0, completedAmount: 0, todayAmount: 0, monthAmount: 0,
    inProgressCount: 0, inProgressAmount: 0, pendingCount: 0, pendingAmount: 0,
    cancelledCount: 0, cancelledAmount: 0, totalOrders: all.length,
  };
  const sellingShops = [];

  for (const order of all) {
    const amount = order.totalAmount || 0;
    if (order.status === "completed") {
      summary.completedCount += 1;
      summary.completedAmount += amount;
      const day = dhakaDay(order.createdAt);
      if (day === today) summary.todayAmount += amount;
      if (day.startsWith(month)) summary.monthAmount += amount;
      if (!sellingShops.includes(String(order.business))) sellingShops.push(String(order.business));
    } else if (order.status === "accepted" || order.status === "ready") {
      summary.inProgressCount += 1;
      summary.inProgressAmount += amount;
    } else if (order.status === "pending") {
      summary.pendingCount += 1;
      summary.pendingAmount += amount;
    } else if (order.status === "cancelled") {
      summary.cancelledCount += 1;
      summary.cancelledAmount += amount;
    }
  }
  for (const key of Object.keys(summary)) {
    if (key.endsWith("Amount")) summary[key] = round(summary[key]);
  }
  summary.sellingBusinesses = sellingShops.length;

  const orders = await BzOrder.find(status ? { status } : {})
    .populate("business", "businessName")
    .populate("buyer", "name")
    .sort({ createdAt: -1 })
    .limit(200)
    .lean();
  res.json({ summary, orders });
}
// ===== FEATURE: Admin sales report - END =====
