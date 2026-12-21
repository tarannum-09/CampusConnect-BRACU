// Module 1, feature 3: an admin approves or rejects new business profiles before they go public.
// The shared CampusConnect admin screen also calls these routes.
import { BzBusiness } from "../../models/business/business.model.js";
import { cleanText, getUserId, isValidId, sendEmailSafely } from "./helpers.js";

// ===== FEATURE: Admin business approval - START =====
// List businesses waiting for review (newest first).
export async function getPendingBusinesses(req, res) {
  const rows = await BzBusiness.find({ status: "pending" })
    .populate("owner", "name email")
    .sort({ createdAt: -1 })
    .lean();

  // name and phone are extra copies for the shared admin screen, which reads those names.
  const businesses = rows.map((row) => ({
    ...row,
    name: row.businessName,
    phone: row.contact?.phone || "",
  }));
  res.json({ businesses });
}

// Approve a pending business so it appears to every user.
export async function approveBusiness(req, res) {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid business ID" });
  const business = await BzBusiness.findOneAndUpdate(
    { _id: req.params.id, status: "pending" },
    { $set: { status: "approved", reviewedBy: getUserId(req), reviewedAt: new Date(), rejectionReason: "" } },
    { new: true }
  ).populate("owner", "email");
  if (!business) return res.status(404).json({ message: "Pending business not found" });

  sendEmailSafely(
    business.owner?.email,
    `Your business "${business.businessName}" is approved`,
    "Your CampusConnect business profile is now public. You can add products and receive orders."
  );
  res.json({ message: "Business approved", business });
}

// Reject a pending business with a reason the owner can read.
export async function rejectBusiness(req, res) {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid business ID" });
  const reason = cleanText(req.body.rejectionReason || req.body.reason);
  if (!reason) return res.status(400).json({ message: "Write a reason for the rejection" });

  const business = await BzBusiness.findOneAndUpdate(
    { _id: req.params.id, status: "pending" },
    { $set: { status: "rejected", reviewedBy: getUserId(req), reviewedAt: new Date(), rejectionReason: reason.slice(0, 500) } },
    { new: true }
  ).populate("owner", "email");
  if (!business) return res.status(404).json({ message: "Pending business not found" });

  sendEmailSafely(
    business.owner?.email,
    `Your business "${business.businessName}" was not approved`,
    `Reason: ${reason}\nEdit your profile on CampusConnect and it will be reviewed again.`
  );
  res.json({ message: "Business rejected", business });
}
// ===== FEATURE: Admin business approval - END =====
