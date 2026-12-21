// This controller handles private chat messages inside a matched Mates & Mobility group.
import { MmMessage } from "../../models/mates-mobility/message.model.js";
import { MmPost } from "../../models/mates-mobility/post.model.js";
import { cleanText, isValidId, notifyUser } from "./helpers.js";

// ===== FEATURE: MM private match chat - START =====
// This function checks if a user is the poster or an accepted mate of the post.
function isMatchedMember(post, userId) {
  if (post.posterId === userId) return true;
  return post.acceptedUsers.some((m) => m.userId === userId);
}

// This function lists private chat messages for matched members of a post.
export async function getMessages(req, res) {
  if (!isValidId(req.params.id)) return res.status(404).json({ message: "Post not found" });
  const post = await MmPost.findById(req.params.id);
  if (!post || post.status === "Removed") return res.status(404).json({ message: "Post not found" });
  if (!isMatchedMember(post, req.user.id)) {
    return res.status(403).json({ message: "Private chat is visible only to the poster and accepted mates" });
  }

  const messages = await MmMessage.find({ postId: post._id }).sort({ createdAt: 1 });
  res.json(messages);
}

// This function sends a message to the post's private match chat and notifies other mates.
export async function sendMessage(req, res) {
  if (!isValidId(req.params.id)) return res.status(404).json({ message: "Post not found" });
  const post = await MmPost.findById(req.params.id);
  if (!post || post.status === "Removed") return res.status(404).json({ message: "Post not found" });
  if (!isMatchedMember(post, req.user.id)) {
    return res.status(403).json({ message: "Only matched participants can send messages" });
  }

  const text = cleanText(req.body?.text);
  if (!text) return res.status(400).json({ message: "Message text cannot be empty" });

  const msg = await MmMessage.create({
    postId: post._id,
    senderId: req.user.id,
    senderName: req.user.name || "Student",
    text,
  });

  const recipients = new Set([post.posterId, ...post.acceptedUsers.map((m) => m.userId)]);
  recipients.delete(req.user.id);
  for (const uid of recipients) {
    await notifyUser({
      userId: uid,
      type: "chat",
      title: `New message in "${post.title}"`,
      message: `${req.user.name}: ${text.slice(0, 80)}`,
      postId: post._id,
    });
  }

  res.status(201).json(msg);
}
// ===== FEATURE: MM private match chat - END =====
