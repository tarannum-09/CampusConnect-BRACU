// Module 3: owner analytics for Chart.js - orders by day or month, revenue from Completed orders,
// top-selling items and average rating trend, all inside a chosen date range.
import { BzBusiness } from "../../models/business/business.model.js";
import { BzOrder } from "../../models/business/order.model.js";
import { BzReview } from "../../models/business/review.model.js";
import { getUserId, isValidId } from "./helpers.js";

const DHAKA_OFFSET_MS = 6 * 60 * 60 * 1000; // Bangladesh is UTC+6

// Turn a date into its period label in Bangladesh time: "2026-12-20" (day) or "2026-12" (month).
function periodOf(date, groupBy) {
  const local = new Date(new Date(date).getTime() + DHAKA_OFFSET_MS).toISOString();
  return groupBy === "month" ? local.slice(0, 7) : local.slice(0, 10);
}

// Read the from/to dates (YYYY-MM-DD, Bangladesh time). Default: the last 30 days.
function readDateRange(query) {
  const today = periodOf(new Date(), "day");
  const monthAgo = periodOf(new Date(Date.now() - 29 * 86400000), "day");
  const from = new Date(`${query.from || monthAgo}T00:00:00+06:00`);
  const to = new Date(`${query.to || today}T23:59:59.999+06:00`);
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()) || from > to) return null;
  return { from, to };
}

// Add one to a counter object, creating the key when needed.
function addTo(map, key, amount) {
  map[key] = (map[key] || 0) + amount;
}

// ===== FEATURE: Business analytics - START =====
// Build every chart's data for one of the owner's businesses.
export async function getAnalytics(req, res) {
  const { businessId } = req.query;
  const groupBy = req.query.groupBy === "month" ? "month" : "day";
  if (!isValidId(businessId)) return res.status(400).json({ message: "Choose one of your businesses" });
  const business = await BzBusiness.findOne({ _id: businessId, owner: getUserId(req) });
  if (!business) return res.status(403).json({ message: "You can only see analytics of your own business" });
  const range = readDateRange(req.query);
  if (!range) return res.status(400).json({ message: "Choose a valid date range (From must be before To)" });

  const inRange = { business: business._id, createdAt: { $gte: range.from, $lte: range.to } };
  const orders = await BzOrder.find(inRange).lean();
  const reviews = await BzReview.find(inRange).lean();

  const ordersPerPeriod = {};
  const revenuePerPeriod = {};
  const itemSales = {};
  const statusCounts = {};
  let revenue = 0;

  for (const order of orders) {
    const period = periodOf(order.createdAt, groupBy);
    addTo(ordersPerPeriod, period, 1);
    addTo(statusCounts, order.status, 1);
    if (order.status === "completed") {
      addTo(revenuePerPeriod, period, order.totalAmount);
      revenue += order.totalAmount;
    }
    if (order.status !== "cancelled" && order.status !== "pending") {
      for (const item of order.items) addTo(itemSales, item.productName, item.quantity);
    }
  }

  const ratingSum = {};
  const ratingCount = {};
  for (const review of reviews) {
    const period = periodOf(review.createdAt, groupBy);
    addTo(ratingSum, period, review.rating);
    addTo(ratingCount, period, 1);
  }

  const periods = Object.keys(ordersPerPeriod).sort();
  const topItems = Object.entries(itemSales)
    .map(([name, quantity]) => ({ name, quantity }))
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, 8);
  const ratingPeriods = Object.keys(ratingCount).sort();

  res.json({
    business: { _id: business._id, businessName: business.businessName, averageRating: business.averageRating },
    groupBy,
    from: range.from,
    to: range.to,
    summary: { totalOrders: orders.length, completedOrders: statusCounts.completed || 0, revenue: Math.round(revenue * 100) / 100 },
    statusCounts,
    ordersByPeriod: periods.map((period) => ({ period, orders: ordersPerPeriod[period], revenue: revenuePerPeriod[period] || 0 })),
    topItems,
    ratingTrend: ratingPeriods.map((period) => ({ period, averageRating: Math.round((ratingSum[period] / ratingCount[period]) * 10) / 10, reviews: ratingCount[period] })),
  });
}
// ===== FEATURE: Business analytics - END =====
