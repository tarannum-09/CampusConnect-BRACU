// Module 3, features 2 and 3: the owner moves an order Pending -> Accepted -> Ready -> Completed
// (or Cancelled). Stock goes down on Accepted and comes back on Cancelled. The buyer gets an email.
import { BzProduct } from "../../models/business/product.model.js";
import { BzOrder } from "../../models/business/order.model.js";
import { ORDER_NEXT_STEPS } from "../../config/business/constants.js";
import { getUserId, isValidId, sendEmailSafely } from "./helpers.js";

// ===== FEATURE: Stock on accept and cancel - START =====
// Take stock for every item. If one item is short, give back what was taken and return false.
async function takeStock(order) {
  const taken = [];
  for (const item of order.items) {
    // The $gte condition makes sure two orders can never take the same last items.
    const result = await BzProduct.updateOne(
      { _id: item.product, stockQuantity: { $gte: item.quantity } },
      { $inc: { stockQuantity: -item.quantity } }
    );
    if (result.modifiedCount === 0) {
      await giveBackStock(taken);
      return { ok: false, shortItem: item.productName };
    }
    taken.push(item);
  }
  // Products that reached 0 stock become Unavailable.
  await BzProduct.updateMany({ _id: { $in: taken.map((item) => item.product) }, stockQuantity: 0 }, { $set: { isAvailable: false } });
  return { ok: true };
}

// Put stock back for the given items. A product that had run out becomes Available again.
async function giveBackStock(items) {
  for (const item of items) {
    const product = await BzProduct.findById(item.product);
    if (!product) continue; // the owner deleted it; nothing to restore
    if (product.stockQuantity === 0) product.isAvailable = true;
    product.stockQuantity += item.quantity;
    await product.save();
  }
}
// ===== FEATURE: Stock on accept and cancel - END =====

// ===== FEATURE: Order status tracking - START =====
// Change an order's status. Only the owner of the order's business may do this.
export async function updateOrderStatus(req, res) {
  const me = getUserId(req);
  const newStatus = req.body.status;
  if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid order ID" });

  const order = await BzOrder.findById(req.params.id)
    .populate("business", "businessName owner")
    .populate("buyer", "name email");
  if (!order) return res.status(404).json({ message: "Order not found" });
  if (String(order.business.owner) !== me) {
    return res.status(403).json({ message: "Only the business owner can change this order" });
  }
  const oldStatus = order.status;
  if (!ORDER_NEXT_STEPS[oldStatus].includes(newStatus)) {
    return res.status(400).json({ message: `An order cannot go from ${oldStatus} to ${newStatus}` });
  }

  // Lock the change: only one request can move the order away from its old status.
  const locked = await BzOrder.updateOne({ _id: order._id, status: oldStatus }, { $set: { status: newStatus } });
  if (locked.modifiedCount === 0) {
    return res.status(409).json({ message: "This order was just changed. Refresh and try again." });
  }

  if (newStatus === "accepted") {
    const stock = await takeStock(order);
    if (!stock.ok) {
      await BzOrder.updateOne({ _id: order._id }, { $set: { status: oldStatus } });
      return res.status(409).json({ message: `Not enough stock for ${stock.shortItem}. Update stock first.` });
    }
    order.stockReserved = true;
  }
  if (newStatus === "cancelled" && order.stockReserved) {
    await giveBackStock(order.items);
    order.stockReserved = false;
  }

  order.status = newStatus;
  order.statusHistory.push({ status: newStatus, changedBy: me, changedAt: new Date() });
  await order.save();

  sendEmailSafely(
    order.buyer.email,
    `Your order ${order.orderNumber} is ${newStatus}`,
    `Your order from ${order.business.businessName} is now ${newStatus.toUpperCase()}.\nOpen CampusConnect to see the details.`
  );
  res.json({ message: `Order marked ${newStatus}`, order });
}
// ===== FEATURE: Order status tracking - END =====
