// This controller lets users report posts or users and lets admins moderate them.
import { MmPost } from "../../models/mates-mobility/post.model.js";
import { MmReport } from "../../models/mates-mobility/report.model.js";
import { MmSuspension } from "../../models/mates-mobility/suspension.model.js";
import { cleanText, isAdminUser, isValidId, notifyUser } from "./helpers.js";

// ===== FEATURE: MM safety reports and admin moderation - START =====
// This function submits a safety report against a mate post or user.
export async function createReport(req, res) {
  const targetType = cleanText(req.body?.targetType);
  const reason = cleanText(req.body?.reason);
  const details = cleanText(req.body?.details);
  const targetPostId = cleanText(req.body?.targetPostId);
  let targetUserId = cleanText(req.body?.targetUserId);
  let targetLabel = cleanText(req.body?.targetLabel);

  if (!["post", "user"].includes(targetType)) {
    return res.status(400).json({ message: "Report targetType must be 'post' or 'user'" });
  }
  if (!reason) return res.status(400).json({ message: "Report reason is required" });

  let validPostId = null;
  if (targetType === "post") {
    if (!isValidId(targetPostId)) return res.status(400).json({ message: "Valid post ID is required" });
    const post = await MmPost.findById(targetPostId);
    if (!post) return res.status(404).json({ message: "Reported post not found" });
    validPostId = post._id;
    targetUserId = post.posterId;
    targetLabel = post.title;
  } else if (!targetUserId) {
    return res.status(400).json({ message: "Target user ID is required" });
  }

  if (String(targetUserId) === String(req.user.id)) {
    return res.status(400).json({ message: "You cannot report your own post or account" });
  }

  const report = await MmReport.create({
    reporterId: req.user.id,
    reporterName: req.user.name || "Student",
    targetType,
    targetPostId: validPostId,
    targetUserId,
    targetLabel: targetLabel || targetUserId,
    reason,
    details,
  });

  res.status(201).json({ message: "Report submitted for admin review", report });
}

// This function lists all safety reports for an admin reviewer.
export async function getReports(req, res) {
  if (!isAdminUser(req.user)) return res.status(403).json({ message: "Admin access required" });
  const reports = await MmReport.find().sort({ createdAt: -1 });
  res.json(reports);
}

// This function lets an admin dismiss a report, remove a post, or suspend a user account.
export async function resolveReport(req, res) {
  if (!isAdminUser(req.user)) return res.status(403).json({ message: "Admin access required" });
  if (!isValidId(req.params.id)) return res.status(404).json({ message: "Report not found" });

  const action = cleanText(req.body?.action);
  const resolutionNote = cleanText(req.body?.resolutionNote);
  if (!["dismiss", "remove_post", "suspend_user"].includes(action)) {
    return res.status(400).json({ message: "Action must be dismiss, remove_post, or suspend_user" });
  }

  const report = await MmReport.findById(req.params.id);
  if (!report) return res.status(404).json({ message: "Report not found" });

  if (action === "dismiss") {
    report.status = "Dismissed";
  } else if (action === "remove_post") {
    if (report.targetPostId) {
      await MmPost.findByIdAndUpdate(report.targetPostId, { status: "Removed" });
    }
    report.status = "Post Removed";
    await notifyUser({
      userId: report.targetUserId,
      type: "moderation",
      title: "Post removed by moderator",
      message: resolutionNote || `Your post "${report.targetLabel}" was removed due to a safety report.`,
      postId: report.targetPostId,
    });
  } else if (action === "suspend_user") {
    if (report.targetUserId) {
      await MmSuspension.findOneAndUpdate(
        { userId: report.targetUserId },
        { $set: { active: true, reason: resolutionNote || report.reason, suspendedBy: req.user.id } },
        { upsert: true }
      );
      if (report.targetPostId) {
        await MmPost.findByIdAndUpdate(report.targetPostId, { status: "Removed" });
      }
      await notifyUser({
        userId: report.targetUserId,
        type: "moderation",
        title: "Account suspended in Mates & Mobility",
        message: resolutionNote || `Your Mates & Mobility access was suspended (${report.reason}).`,
      });
    }
    report.status = "User Suspended";
  }

  report.resolutionNote = resolutionNote;
  report.reviewedBy = req.user.name || req.user.id;
  report.reviewedAt = new Date();
  await report.save();

  res.json({ message: `Report marked ${report.status}`, report });
}
// ===== FEATURE: MM safety reports and admin moderation - END =====
