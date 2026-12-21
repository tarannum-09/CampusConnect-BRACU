// This controller validates Khabar Dabar orders and manages KD order status.
// New orders are randomly assigned to one of the two pickup pillars.
import mongoose from "mongoose";
import { ORDER_STATUSES } from "../../config/khabar-dabar/constants.js";
import { KdFood } from "../../models/khabar-dabar/food.model.js";
import { KdOrder } from "../../models/khabar-dabar/order.model.js";

const ADMIN_ORDER_STATUSES = ORDER_STATUSES.filter((status) => status !== "Pending Payment");

// ===== FEATURE: KD order history, status, and pickup verification - START =====
// GET /api/orders?status=&station=   (admin) - soonest pickup first
export async function getOrders(req, res) {
  const { status, station } = req.query;
  const filter = {
    $or: [
      { paymentStatus: "paid" },
      { paymentSimulated: true },
      { paymentStatus: { $exists: false } },
    ],
  };
  if (status) filter.status = status;
  if (station) filter.station = station;
  res.json(await KdOrder.find(filter).sort({ pickupDate: 1, pickupTime: 1, orderNumber: 1 }));
}

export async function getOrder(req, res) {
  const filter = { _id: req.params.id };
  if (req.user.role === "user") filter.userId = req.user.id;
  const order = mongoose.isValidObjectId(req.params.id) ? await KdOrder.findOne(filter) : null;
  return order ? res.json(order) : res.status(404).json({ message: "Order not found" });
}

export async function updateOrderStatus(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: "Order not found" });
  if (!ADMIN_ORDER_STATUSES.includes(req.body.status)) {
    return res.status(400).json({ message: "Invalid order status", allowedStatuses: ADMIN_ORDER_STATUSES });
  }
  const checkedOrder = await KdOrder.findById(req.params.id);
  if (!checkedOrder) return res.status(404).json({ message: "Order not found" });
  if (checkedOrder.paymentStatus !== "paid" && !checkedOrder.paymentSimulated) {
    return res.status(400).json({ message: "Only paid orders can be updated" });
  }
  if (req.body.status === "Completed" && !checkedOrder.pickupVerified) {
    return res.status(400).json({ message: "Verify the pickup token before completing this order" });
  }
  const order = await KdOrder.findByIdAndUpdate(req.params.id, { status: req.body.status }, { returnDocument: "after" });
  return order ? res.json({ message: "Order status updated successfully", order }) : res.status(404).json({ message: "Order not found" });
}

// Staff verifies the student's token, then the pickup is completed.
export async function verifyPickup(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: "Order not found" });
  const token = typeof req.body.token === "string" ? req.body.token.trim().toUpperCase() : "";
  if (!token) return res.status(400).json({ message: "Pickup token is required" });

  const order = await KdOrder.findById(req.params.id);
  if (!order) return res.status(404).json({ message: "Order not found" });
  if (order.paymentStatus !== "paid" && !order.paymentSimulated) {
    return res.status(400).json({ message: "Only paid orders can be picked up" });
  }
  if (order.status !== "Ready") return res.status(400).json({ message: "The order must be Ready before pickup" });
  if (order.pickupVerified) return res.status(400).json({ message: "This pickup is already verified" });
  if (order.pickupToken !== token) return res.status(400).json({ message: "Pickup token is incorrect" });

  order.pickupVerified = true;
  order.status = "Completed";
  await order.save();
  res.json({ message: "Pickup verified successfully", order });
}
// ===== FEATURE: KD order history, status, and pickup verification - END =====
