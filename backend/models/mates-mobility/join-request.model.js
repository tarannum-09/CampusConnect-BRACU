// This model stores join requests sent by students for Mates & Mobility posts.
// ===== FEATURE: MM join requests - START =====
import mongoose from "mongoose";

const mmJoinRequestSchema = new mongoose.Schema(
  {
    postId: { type: mongoose.Schema.Types.ObjectId, ref: "MmPost", required: true, index: true },
    requesterId: { type: String, required: true, index: true },
    requesterName: { type: String, required: true, trim: true },
    requesterEmail: { type: String, default: "", trim: true },
    requesterPhone: { type: String, default: "", trim: true },
    message: { type: String, required: true, trim: true, maxlength: 300 },
    status: { type: String, enum: ["Pending", "Accepted", "Declined"], default: "Pending", index: true },
    respondedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

mmJoinRequestSchema.index({ postId: 1, requesterId: 1 }, { unique: true, name: "mm_post_requester_unique" });

export const MmJoinRequest = mongoose.model("MmJoinRequest", mmJoinRequestSchema, "mm_join_requests");
// ===== FEATURE: MM join requests - END =====
