// This controller handles similar resolved suggestions, bookmarks, my topics, and resolved library.
import { StProfile } from "../../models/study/profile.model.js";
import { StTopic } from "../../models/study/topic.model.js";
import { getOrCreateProfile, getProfileMap, publicUser } from "../../utils/study/profile.js";
import { serializeTopic } from "../../utils/study/serialize.js";
import { toList } from "./topic.controller.js";

const AUTHOR_FIELDS = "name tag";
const escapeRegex = (text) => String(text).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Formats a resolved topic suggestion item.
function formatSuggestion(topic) {
  return {
    _id: topic._id,
    title: topic.title,
    course: topic.course,
    tags: topic.tags,
    answersCount: topic.answersCount,
    bestAnswerBy: topic.bestAnswer?.author?.name || null,
    resolvedAt: topic.resolvedAt,
  };
}

// ===== FEATURE: Study suggestions, bookmarks, and resolved library - START =====
// GET /api/study/topics/similar?q= - suggests resolved topics by keyword and tag matching (no AI).
export async function getSimilarTopics(req, res) {
  const query = String(req.query.q || "").trim();
  if (query.length < 3) return res.json({ query, suggestions: [] });

  let topics = await StTopic.find({ $text: { $search: query }, status: "Resolved" }, { score: { $meta: "textScore" } })
    .sort({ score: { $meta: "textScore" } })
    .limit(5)
    .populate({ path: "bestAnswer", select: "author", populate: { path: "author", select: "name" } });

  if (topics.length === 0) {
    const words = query.toLowerCase().split(/\s+/).filter((w) => w.length >= 2).slice(0, 5);
    if (words.length > 0) {
      const rx = new RegExp(words.map(escapeRegex).join("|"), "i");
      topics = await StTopic.find({ status: "Resolved", $or: [{ title: rx }, { tags: { $in: words } }] })
        .sort({ resolvedAt: -1 })
        .limit(5)
        .populate({ path: "bestAnswer", select: "author", populate: { path: "author", select: "name" } });
    }
  }

  res.json({ query, matchedBy: "keywords & tags", suggestions: topics.map(formatSuggestion) });
}

// POST /api/study/topics/:id/bookmark - toggles a topic bookmark in the caller's StProfile.
export async function toggleBookmark(req, res) {
  const topic = await StTopic.findById(req.params.id);
  if (!topic) return res.status(404).json({ message: "Topic not found" });

  await getOrCreateProfile(req.user.id);
  const added = await StProfile.updateOne({ user: req.user.id, bookmarks: { $ne: topic._id } }, { $addToSet: { bookmarks: topic._id } });

  let bookmarked = true;
  if (added.modifiedCount === 1) {
    await StTopic.updateOne({ _id: topic._id }, { $inc: { bookmarksCount: 1 } });
  } else {
    await StProfile.updateOne({ user: req.user.id }, { $pull: { bookmarks: topic._id } });
    await StTopic.updateOne({ _id: topic._id, bookmarksCount: { $gt: 0 } }, { $inc: { bookmarksCount: -1 } });
    bookmarked = false;
  }
  res.json({ message: bookmarked ? "Topic bookmarked" : "Bookmark removed", topicId: topic._id, bookmarked });
}

// GET /api/study/topics/bookmarks - lists the logged-in user's bookmarked topics.
export async function getBookmarks(req, res) {
  await getOrCreateProfile(req.user.id);
  const profile = await StProfile.findOne({ user: req.user.id }).populate({ path: "bookmarks", populate: { path: "author", select: AUTHOR_FIELDS } });
  const saved = (profile?.bookmarks || []).filter(Boolean);
  const profileMap = await getProfileMap(saved.map((t) => t.author));
  res.json({ total: saved.length, bookmarks: saved.map((t) => serializeTopic(t, req.user, profileMap, profile)) });
}

// Builds the MongoDB filter for topics posted by or assigned to userId.
export function myTopicsFilter(userId, statusQuery) {
  const filter = { $or: [{ author: userId }, { selectedHelpers: userId }] };
  if (statusQuery) filter.status = { $in: toList(statusQuery) };
  return filter;
}

// GET /api/study/topics/mine - lists topics posted by or assigned to the logged-in user.
export async function getMyTopics(req, res) {
  const filter = myTopicsFilter(req.user.id, req.query.status);
  const [topics, viewerProfile] = await Promise.all([
    StTopic.find(filter).sort({ createdAt: -1 }).populate("author", AUTHOR_FIELDS).populate("selectedHelpers", AUTHOR_FIELDS),
    getOrCreateProfile(req.user.id),
  ]);
  const profileMap = await getProfileMap(topics.flatMap((t) => [t.author, ...(t.selectedHelpers || [])]));
  res.json({ total: topics.length, topics: topics.map((t) => serializeTopic(t, req.user, profileMap, viewerProfile)) });
}

// GET /api/study/topics/resolved - browses resolved topics with best-answer excerpts.
export async function getResolvedLibrary(req, res) {
  const { q, course, tag, sort = "upvotes" } = req.query;
  const filter = { status: "Resolved" };
  if (q) filter.$text = { $search: String(q) };
  if (course) filter.course = { $in: toList(course).map((c) => c.toUpperCase()) };
  if (tag) filter.tags = { $in: toList(tag).map((t) => t.toLowerCase()) };

  const [topics, viewerProfile] = await Promise.all([
    StTopic.find(filter).sort({ resolvedAt: -1 }).limit(50).populate({ path: "bestAnswer", select: "body upvoteCount author", populate: { path: "author", select: AUTHOR_FIELDS } }),
    getOrCreateProfile(req.user.id),
  ]);

  const profileMap = await getProfileMap(topics.map((t) => t.bestAnswer?.author));
  const bookmarkIds = new Set((viewerProfile.bookmarks || []).map((id) => String(id)));
  const items = topics.map((t) => ({
    _id: t._id,
    title: t.title,
    course: t.course,
    tags: t.tags,
    status: t.status,
    answersCount: t.answersCount,
    resolvedAt: t.resolvedAt,
    isBookmarked: bookmarkIds.has(String(t._id)),
    bestAnswer: t.bestAnswer
      ? { _id: t.bestAnswer._id, excerpt: t.bestAnswer.body.slice(0, 180), upvotes: t.bestAnswer.upvoteCount, author: publicUser(t.bestAnswer.author, profileMap.get(String(t.bestAnswer.author?._id))) }
      : null,
  }));

  if (sort === "upvotes") items.sort((a, b) => (b.bestAnswer?.upvotes || 0) - (a.bestAnswer?.upvotes || 0));
  res.json({ total: items.length, topics: items });
}
// ===== FEATURE: Study suggestions, bookmarks, and resolved library - END =====
