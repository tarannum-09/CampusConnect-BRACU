// This controller manages join requests, match acceptance, and meetup completion.
import { MmJoinRequest } from "../../models/mates-mobility/join-request.model.js";
import { MmPost } from "../../models/mates-mobility/post.model.js";
import { MmProfile } from "../../models/mates-mobility/profile.model.js";
import { checkNotSuspended, cleanText, formatPostForViewer, isValidId, notifyUser } from "./helpers.js";

// ===== FEATURE: MM join requests and seat updates - START =====
// This function sends a student's join request with a short message to a mate post.
export async function sendJoinRequest(req, res) {
  const suspended = await checkNotSuspended(req.user.id);
  if (suspended) return res.status(403).json({ message: suspended });
  if (!isValidId(req.params.id)) return res.status(404).json({ message: "Post not found" });

  const post = await MmPost.findById(req.params.id);
  if (!post || post.status === "Removed") return res.status(404).json({ message: "Post not found" });
  if (post.posterId === req.user.id) return res.status(400).json({ message: "You cannot join your own post" });
  if (post.status !== "Open" || post.seatsLeft < 1 || post.expiresAt < new Date()) {
    return res.status(400).json({ message: "This post is no longer accepting join requests" });
  }

  const message = cleanText(req.body?.message);
  if (!message) return res.status(400).json({ message: "Please write a short message for the poster" });

  const existing = await MmJoinRequest.findOne({ postId: post._id, requesterId: req.user.id });
  if (existing) return res.status(409).json({ message: `You already sent a join request (${existing.status})` });

  const profile = await MmProfile.findOne({ userId: req.user.id });
  const joinRequest = await MmJoinRequest.create({
    postId: post._id,
    requesterId: req.user.id,
    requesterName: req.user.name || "Student",
    requesterEmail: req.user.email || "",
    requesterPhone: profile?.contactPhone || "",
    message,
  });

  await notifyUser({
    userId: post.posterId,
    type: "join_request",
    title: "New join request",
    message: `${req.user.name} requested to join "${post.title}".`,
    postId: post._id,
  });

  res.status(201).json({ message: "Join request sent", joinRequest });
}

// This function lists join requests on a post for the poster.
export async function getPostJoinRequests(req, res) {
  if (!isValidId(req.params.id)) return res.status(404).json({ message: "Post not found" });
  const post = await MmPost.findById(req.params.id);
  if (!post) return res.status(404).json({ message: "Post not found" });
  if (post.posterId !== req.user.id) return res.status(403).json({ message: "Only the poster can view join requests" });

  const requests = await MmJoinRequest.find({ postId: post._id }).sort({ createdAt: -1 });
  res.json(requests);
}

// This function lists all join requests sent by the logged-in user.
export async function getMyJoinRequests(req, res) {
  const requests = await MmJoinRequest.find({ requesterId: req.user.id }).populate("postId", "title category area eventDate eventTime status").sort({ createdAt: -1 });
  res.json(requests);
}

// This function lets the poster accept or decline a pending join request and updates seats.
export async function respondJoinRequest(req, res) {
  if (!isValidId(req.params.id)) return res.status(404).json({ message: "Join request not found" });
  const action = cleanText(req.body?.action);
  if (!["accept", "decline"].includes(action)) {
    return res.status(400).json({ message: "Action must be 'accept' or 'decline'" });
  }

  const joinReq = await MmJoinRequest.findById(req.params.id);
  if (!joinReq) return res.status(404).json({ message: "Join request not found" });
  const post = await MmPost.findById(joinReq.postId);
  if (!post) return res.status(404).json({ message: "Post not found" });
  if (post.posterId !== req.user.id) return res.status(403).json({ message: "Only the poster can respond" });
  if (joinReq.status !== "Pending") return res.status(400).json({ message: `Request is already ${joinReq.status}` });

  if (action === "decline") {
    joinReq.status = "Declined";
    joinReq.respondedAt = new Date();
    await joinReq.save();
    await notifyUser({
      userId: joinReq.requesterId,
      type: "declined",
      title: "Join request declined",
      message: `Your request for "${post.title}" was declined.`,
      postId: post._id,
    });
    return res.json({ message: "Join request declined", joinRequest: joinReq, post: formatPostForViewer(post, req.user.id) });
  }

  if (post.seatsLeft < 1 || post.status !== "Open") {
    return res.status(400).json({ message: "No seats left on this post" });
  }

  const already = post.acceptedUsers.some((m) => m.userId === joinReq.requesterId);
  if (!already) {
    post.acceptedUsers.push({
      userId: joinReq.requesterId,
      name: joinReq.requesterName,
      email: joinReq.requesterEmail,
      contactPhone: joinReq.requesterPhone,
    });
    post.seatsLeft = Math.max(0, post.seatsLeft - 1);
    if (post.seatsLeft === 0) post.status = "Full";
    await post.save();
  }

  joinReq.status = "Accepted";
  joinReq.respondedAt = new Date();
  await joinReq.save();

  await notifyUser({
    userId: joinReq.requesterId,
    type: "accepted",
    title: "Match accepted!",
    message: `You were accepted into "${post.title}". Contact details and private chat are now unlocked.`,
    postId: post._id,
  });

  res.json({ message: "Join request accepted", joinRequest: joinReq, post: formatPostForViewer(post, req.user.id) });
}
// ===== FEATURE: MM join requests and seat updates - END =====

// ===== FEATURE: MM meetup completion and confirmation - START =====
// This function lets the poster mark a meetup as Completed and notifies matched mates.
export async function completePost(req, res) {
  if (!isValidId(req.params.id)) return res.status(404).json({ message: "Post not found" });
  const post = await MmPost.findById(req.params.id);
  if (!post) return res.status(404).json({ message: "Post not found" });
  if (post.posterId !== req.user.id) return res.status(403).json({ message: "Only the poster can mark completed" });
  if (post.status === "Completed") return res.status(400).json({ message: "Post is already completed" });

  post.status = "Completed";
  post.completedAt = new Date();
  await post.save();

  for (const member of post.acceptedUsers) {
    await notifyUser({
      userId: member.userId,
      type: "completed",
      title: "Meetup marked completed",
      message: `"${post.title}" was marked completed. Please confirm participation and rate your mates.`,
      postId: post._id,
    });
  }

  res.json({ message: "Meetup marked as completed", post: formatPostForViewer(post, req.user.id) });
}

// This function lets an accepted mate confirm their participation after completion.
export async function confirmParticipation(req, res) {
  if (!isValidId(req.params.id)) return res.status(404).json({ message: "Post not found" });
  const post = await MmPost.findById(req.params.id);
  if (!post) return res.status(404).json({ message: "Post not found" });
  if (post.status !== "Completed") return res.status(400).json({ message: "Poster must mark the meetup Completed first" });

  const member = post.acceptedUsers.find((m) => m.userId === req.user.id);
  if (!member) return res.status(403).json({ message: "Only accepted participants can confirm participation" });

  member.confirmed = true;
  await post.save();
  res.json({ message: "Participation confirmed", post: formatPostForViewer(post, req.user.id) });
}
// ===== FEATURE: MM meetup completion and confirmation - END =====
