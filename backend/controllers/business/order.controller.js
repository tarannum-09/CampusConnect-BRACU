// Module 3, feature 1: a buyer places an order with one business; both sides list their orders.
import { BzBusiness } from "../../models/business/business.model.js";
import { BzProduct } from "../../models/business/product.model.js";
import { BzOrder } from "../../models/business/order.model.js";
import { BzReview } from "../../models/business/review.model.js";
import { FULFILLMENT_TYPES, LIMITS } from "../../config/business/constants.js";
import { cleanText, getUserId, isValidId, sendEmailSafely } from "./helpers.js";

// Make a short readable order number such as BZ-LQ3K9-7F2A.
function makeOrderNumber() {
  const time = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `BZ-${time}-${random}`;
}

// Check the cart rows and build order items with current prices. Returns { items } or { error }.
async function buildOrderItems(rows, businessId) {
  if (!Array.isArray(rows) || rows.length === 0) return { error: "Add at least one item" };
  if (rows.length > LIMITS.maxItemsPerOrder) return { error: `At most ${LIMITS.maxItemsPerOrder} different items per order` };

  const items = [];
  const seen = [];
  for (const row of rows) {
    const quantity = Number(row.quantity);
    if (!isValidId(row.productId) || seen.includes(String(row.productId))) {
      return { error: "Each item must be a valid product and appear once" };
    }
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > LIMITS.maxQuantityPerItem) {
      return { error: `Quantity must be a whole number from 1 to ${LIMITS.maxQuantityPerItem}` };
    }
    seen.push(String(row.productId));

    const product = await BzProduct.findOne({ _id: row.productId, business: businessId, isAvailable: true });
    if (!product) return { error: "An item is no longer available. Refresh and try again." };
    if (product.stockQuantity < quantity) return { error: `Only ${product.stockQuantity} left of ${product.productName}` };

    const lineTotal = Math.round(product.price * quantity * 100) / 100;
    items.push({ product: product._id, productName: product.productName, quantity, unitPrice: product.price, lineTotal });
  }
  return { items };
}

// ===== FEATURE: Place order - START =====
// Place an order. Stock is NOT taken yet; it is taken when the owner accepts.
export async function placeOrder(req, res) {
  const me = getUserId(req);
  const { businessId, fulfillment } = req.body;
  const preferredPlace = cleanText(req.body.preferredPlace);
  const when = new Date(req.body.preferredDateTime);

  if (!isValidId(businessId)) return res.status(400).json({ message: "Choose a business" });
  if (!FULFILLMENT_TYPES.includes(fulfillment)) return res.status(400).json({ message: "Choose pickup or delivery" });
  if (!preferredPlace || preferredPlace.length > 300) return res.status(400).json({ message: "Enter the pickup or delivery place" });
  if (Number.isNaN(when.getTime()) || when.getTime() < Date.now() - 60_000) {
    return res.status(400).json({ message: "Choose a future date and time" });
  }

  const business = await BzBusiness.findOne({ _id: businessId, status: "approved" }).populate("owner", "email");
  if (!business) return res.status(404).json({ message: "Business not found" });
  if (String(business.owner._id) === me) return res.status(400).json({ message: "You cannot order from your own business" });

  const { items, error } = await buildOrderItems(req.body.items, business._id);
  if (error) return res.status(400).json({ message: error });

  let totalAmount = 0;
  for (const item of items) totalAmount += item.lineTotal;

  const order = await BzOrder.create({
    orderNumber: makeOrderNumber(),
    business: business._id,
    buyer: me,
    items,
    totalAmount: Math.round(totalAmount * 100) / 100,
    fulfillment,
    preferredPlace,
    preferredDateTime: when,
    paymentMethod: fulfillment === "pickup" ? "cash_on_pickup" : "cash_on_delivery",
    note: cleanText(req.body.note).slice(0, 500),
    statusHistory: [{ status: "pending", changedBy: me }],
  });

  sendEmailSafely(
    business.owner.email,
    `New order ${order.orderNumber} for ${business.businessName}`,
    `Items: ${items.map((item) => `${item.productName} x ${item.quantity}`).join(", ")}\nTotal: BDT ${order.totalAmount}\n${fulfillment} at ${preferredPlace}, ${when.toLocaleString("en-GB", { timeZone: "Asia/Dhaka" })}\n\nSign in to CampusConnect to accept it.`
  );
  res.status(201).json({ message: "Order placed. The owner will accept it soon.", order });
}
// ===== FEATURE: Place order - END =====

// ===== FEATURE: Order lists - START =====
// List my orders: box=sent (I bought) or box=received (orders to my businesses).
export async function getOrders(req, res) {
  const me = getUserId(req);
  let filter = { buyer: me };
  if (req.query.box === "received") {
    const myBusinessIds = await BzBusiness.find({ owner: me }).distinct("_id");
    filter = { business: { $in: myBusinessIds } };
  }
  if (req.query.status) filter.status = cleanText(req.query.status);

  const orders = await BzOrder.find(filter)
    .populate("business", "businessName logo contact")
    .populate("buyer", "name email")
    .sort({ createdAt: -1 })
    .lean();

  // Mark which of my completed orders I already reviewed, so the review button can hide.
  const reviewedIds = await BzReview.find({ order: { $in: orders.map((order) => order._id) } }).distinct("order");
  const reviewed = reviewedIds.map(String);
  for (const order of orders) order.reviewed = reviewed.includes(String(order._id));

  res.json({ orders });
}
// ===== FEATURE: Order lists - END =====
