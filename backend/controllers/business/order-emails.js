// Email text sent to the buyer when the owner changes an order's status (Module 3).
import { ORDER_PAYMENT_LABELS } from "../../config/business/constants.js";

const TITLES = {
  accepted: "Order confirmed",
  ready: "Order ready",
  completed: "Order completed",
  cancelled: "Order cancelled",
};

const LINES = {
  accepted: "Good news! The shop has accepted and confirmed your order.",
  ready: "Your order is ready. Please collect it at the time you chose.",
  completed: "Your order is completed. Thank you! You can now rate the shop in CampusConnect.",
  cancelled: "Sorry, the shop has cancelled your order.",
};

// Build the subject and body of a status email for one order.
export function buildStatusEmail(order, status) {
  const items = order.items.map((item) => `- ${item.productName} x ${item.quantity} = Tk ${item.lineTotal}`).join("\n");
  const when = new Date(order.preferredDateTime).toLocaleString("en-GB", { timeZone: "Asia/Dhaka", dateStyle: "medium", timeStyle: "short" });
  const place = order.fulfillment === "pickup" ? "Pickup at" : "Delivery to";
  const subject = `${TITLES[status] || `Order ${status}`}: ${order.orderNumber} (${order.business.businessName})`;
  const text = [
    `Hi ${order.buyer.name || "there"},`,
    "",
    LINES[status] || `Your order is now ${status}.`,
    "",
    `Order: ${order.orderNumber}`,
    `Shop: ${order.business.businessName}`,
    items,
    `Total: Tk ${order.totalAmount} (${ORDER_PAYMENT_LABELS[order.paymentMethod] || "Cash"})`,
    `${place}: ${order.preferredPlace}, ${when}`,
    "",
    "Open CampusConnect > Business > My orders to see the details.",
  ].join("\n");
  return { subject, text };
}
