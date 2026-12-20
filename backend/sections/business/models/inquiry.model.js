// A customer's question to a business owner, with every reply kept in one thread (bz_inquiries).
import mongoose from "mongoose";

const messageSchema = new mongoose.Schema({
  sender: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  senderRole: { type: String, enum: ["customer", "owner"], required: true },
  message: { type: String, required: true, trim: true, maxlength: 2000 },
  sentAt: { type: Date, default: Date.now },
});

const inquirySchema = new mongoose.Schema(
  {
    business: { type: mongoose.Schema.Types.ObjectId, ref: "BzBusiness", required: true, index: true },
    product: { type: mongoose.Schema.Types.ObjectId, ref: "BzProduct", default: null },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    subject: { type: String, trim: true, maxlength: 150, default: "Product inquiry" },
    messages: { type: [messageSchema], default: [] },
    status: { type: String, enum: ["open", "closed"], default: "open" },
  },
  { timestamps: true }
);

export const BzInquiry =
  mongoose.models.BzInquiry || mongoose.model("BzInquiry", inquirySchema, "bz_inquiries");

export default BzInquiry;
