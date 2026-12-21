// This model stores Khabar Dabar orders and counters in kd-prefixed collections.
// ===== FEATURE: KD order and pickup data - START =====
import mongoose from "mongoose";
import { ORDER_STATUSES } from "../../config/khabar-dabar/constants.js";

const itemSchema = new mongoose.Schema(
  {
    foodId: { type: mongoose.Schema.Types.ObjectId, ref: "KdFood", required: true },
    name: String,
    price: Number,
    quantity: { type: Number, required: true, min: 1 },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: Number, unique: true }, // short number staff and students can read out: #1, #2, ...
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    studentName: { type: String, required: true, trim: true },
    items: { type: [itemSchema], validate: (v) => v.length > 0 },
    station: { type: String, default: "" },
    pickupDate: { type: String, required: true },
    pickupTime: { type: String, required: true },
    totalAmount: { type: Number, required: true },
    status: { type: String, enum: ORDER_STATUSES, default: "Pending Payment" },
    pickupToken: { type: String },
    pickupVerified: { type: Boolean, default: false },
    paymentMethod: String,
    paymentSimulated: Boolean,
    paymentStatus: { type: String, enum: ["pending", "paid", "failed", "cancelled"] },
    paymentTransactionId: { type: String, unique: true, sparse: true },
    paymentValidationId: String,
  },
  {
    timestamps: { createdAt: "createdAt", updatedAt: false },
    toJSON: { virtuals: true, versionKey: false, transform: (_, ret) => { delete ret._id; } },
  }
);

orderSchema.index(
  { pickupToken: 1 },
  { unique: true, partialFilterExpression: { pickupToken: { $type: "string" } } }
);

// Counter collection gives each new KD order the next number safely, even with simultaneous orders.
const KdCounter = mongoose.model("KdCounter", new mongoose.Schema({ _id: String, seq: { type: Number, default: 0 } }), "kd_counters");
export const nextKdOrderNumber = async () =>
  (await KdCounter.findByIdAndUpdate("orders", { $inc: { seq: 1 } }, { returnDocument: "after", upsert: true })).seq;

export const KdOrder = mongoose.model("KdOrder", orderSchema, "kd_orders");
// ===== FEATURE: KD order and pickup data - END =====
