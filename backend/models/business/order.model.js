// An order a buyer places with one business; the owner moves it through its statuses (bz_orders).
import mongoose from "mongoose";
import { FULFILLMENT_TYPES, ORDER_STATUSES, PAYMENT_METHODS } from "../../config/business/constants.js";

const orderItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: "BzProduct", required: true },
    productName: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
    lineTotal: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const historySchema = new mongoose.Schema(
  {
    status: { type: String, enum: ORDER_STATUSES },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    changedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true },
    business: { type: mongoose.Schema.Types.ObjectId, ref: "BzBusiness", required: true, index: true },
    buyer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    items: { type: [orderItemSchema], required: true },
    totalAmount: { type: Number, required: true, min: 0 },
    fulfillment: { type: String, enum: FULFILLMENT_TYPES, default: "pickup" },
    preferredPlace: { type: String, required: true, trim: true, maxlength: 300 },
    preferredDateTime: { type: Date, required: true },
    paymentMethod: { type: String, enum: PAYMENT_METHODS, default: "cash_on_pickup" },
    note: { type: String, trim: true, default: "", maxlength: 500 },
    status: { type: String, enum: ORDER_STATUSES, default: "pending", index: true },
    stockReserved: { type: Boolean, default: false }, // true after stock was taken on "accepted"
    statusHistory: { type: [historySchema], default: [] },
  },
  { timestamps: true }
);

orderSchema.index({ business: 1, createdAt: -1 });

export const BzOrder = mongoose.models.BzOrder || mongoose.model("BzOrder", orderSchema, "bz_orders");

export default BzOrder;
