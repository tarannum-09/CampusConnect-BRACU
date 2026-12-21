// This controller manages helper applications and single-helper selection for Paid and Unpaid topics.
import { StApplication } from "../../models/study/application.model.js";
import { StTopic } from "../../models/study/topic.model.js";
import { getOrCreateProfile, getProfileMap } from "../../utils/study/profile.js";
import { safeNotify } from "../../utils/study/notify.js";
import { computeTrust } from "../../utils/study/trust.js";

// ===== FEATURE: Study Section helper applications and selection - START =====
// POST /api/study/topics/:id/apply - lets a helper apply on an Unpaid topic (Paid topics use quotes).
export async function applyToHelp(req, res) {
  const topic = await StTopic.findById(req.params.id);
  if (!topic) return res.status(404).json({ message: "Topic not found" });
  if (topic.requestType === "Paid") return res.status(400).json({ message: "Submit a quote on Paid topics instead of applying" });
  if (String(topic.author) === String(req.user.id)) return res.status(400).json({ message: "You cannot apply to help on your own topic" });
  if (!["Open", "In progress"].includes(topic.status)) return res.status(400).json({ message: `This topic is ${topic.status.toLowerCase()} and not taking helpers` });
  if ((topic.selectedHelpers || []).length > 0) return res.status(409).json({ message: "A helper has already been chosen for this topic" });

  await getOrCreateProfile(req.user.id);

  const existing = await StApplication.findOne({ topic: topic._id, helper: req.user.id });
  if (existing) return res.status(409).json({ message: "You have already applied to help on this topic" });

  const message = (typeof req.body?.message === "string" && req.body.message.trim()) || "I can help with this topic.";
  if (message.length > 500) return res.status(400).json({ message: "Message must be 500 characters or fewer" });

  const application = await StApplication.create({ topic: topic._id, helper: req.user.id, message });
  await safeNotify({ userId: topic.author, type: "claim", title: "New helper application", message: `${req.user.name} applied to help on "${topic.title}".`, link: `#/topics/${topic._id}/applicants` });
  res.status(201).json({ message: "Application sent to the poster", application });
}

// GET /api/study/topics/:id/applicants - lists applicants sorted by trust score for the topic poster.
export async function getApplicants(req, res) {
  const topic = await StTopic.findById(req.params.id);
  if (!topic) return res.status(404).json({ message: "Topic not found" });
  const isOwner = String(topic.author) === String(req.user.id);
  const isModerator = ["admin", "campus_admin", "moderator"].includes(req.user.role);
  if (!isOwner && !isModerator) return res.status(403).json({ message: "Only the poster can view applicants" });

  const applications = await StApplication.find({ topic: topic._id }).populate("helper", "name tag");
  const profileMap = await getProfileMap(applications.map((item) => item.helper));
  const applicants = applications
    .map((item) => {
      const profile = profileMap.get(String(item.helper?._id));
      const trust = computeTrust(profile);
      return {
        applicationId: item._id,
        status: item.status,
        message: item.message,
        appliedAt: item.createdAt,
        helper: {
          _id: item.helper._id,
          name: item.helper.name,
          department: profile?.department || "CSE",
          studentsHelped: profile?.stats?.completedRequests || 0,
          trustScore: trust.score,
          trustLabel: trust.label,
        },
      };
    })
    .sort((a, b) => b.helper.trustScore - a.helper.trustScore);

  res.json({ topic: { _id: topic._id, title: topic.title, course: topic.course, status: topic.status }, total: applicants.length, sortedBy: "trust rate", applicants });
}

// Builds the atomic filter ensuring only one helper can ever be selected for a topic.
export function buildSelectHelperFilter(topicId) {
  return { _id: topicId, selectedHelpers: { $size: 0 }, status: { $nin: ["Resolved", "Closed"] } };
}

// Marks the chosen application Selected and declines all competing applications for the topic.
async function syncSelectedApplications(topicId, selectedAppId) {
  await StApplication.updateOne({ _id: selectedAppId }, { $set: { status: "Selected" } });
  await StApplication.updateMany({ topic: topicId, _id: { $ne: selectedAppId } }, { $set: { status: "Declined" } });
}

// PATCH /api/study/topics/:id/applicants/:appId/select - atomically accepts one helper and closes remaining applications.
export async function selectApplicant(req, res) {
  const topic = await StTopic.findById(req.params.id);
  if (!topic) return res.status(404).json({ message: "Topic not found" });
  if (String(topic.author) !== String(req.user.id)) return res.status(403).json({ message: "Only the poster can select a helper" });
  if (["Resolved", "Closed"].includes(topic.status)) return res.status(400).json({ message: `This topic is already ${topic.status.toLowerCase()}` });

  const application = await StApplication.findOne({ _id: req.params.appId, topic: topic._id }).populate("helper", "name tag");
  if (!application) return res.status(404).json({ message: "Application not found for this topic" });

  const locked = await StTopic.findOneAndUpdate(
    buildSelectHelperFilter(topic._id),
    {
      $set: {
        selectedHelpers: [application.helper._id],
        claimedBy: application.helper._id,
        claimedAt: new Date(),
        ...(topic.status === "Open" ? { status: "In progress" } : {}),
      },
    },
    { returnDocument: "after" }
  );
  if (!locked) return res.status(409).json({ message: "Only one helper can be accepted for this topic" });

  await syncSelectedApplications(topic._id, application._id);
  await safeNotify({ userId: application.helper._id, type: "claim", title: "You were selected to help", message: `The poster accepted you for "${topic.title}".`, link: `#/topics/${topic._id}` });
  const trust = computeTrust(await getOrCreateProfile(application.helper._id));
  res.json({
    message: `${application.helper.name} was accepted as the helper for this topic`,
    application: { applicationId: application._id, status: "Selected", helper: { _id: application.helper._id, name: application.helper.name, trustScore: trust.score, trustLabel: trust.label } },
  });
}
// ===== FEATURE: Study Section helper applications and selection - END =====
