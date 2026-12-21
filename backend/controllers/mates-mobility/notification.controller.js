// This controller lists in-app notifications, creates meetup reminders, and marks items read.
import { MmNotification } from "../../models/mates-mobility/notification.model.js";
import { MmPost } from "../../models/mates-mobility/post.model.js";
import { isValidId } from "./helpers.js";

// ===== FEATURE: MM in-app notifications and meetup reminders - START =====
// This function creates today's/tomorrow's meetup reminder notifications if not already sent.
async function ensureMeetupReminders(userId) {
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });
  const tomorrow = new Date(Date.now() + 86400000).toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });

  const upcoming = await MmPost.find({
    status: { $in: ["Open", "Full"] },
    eventDate: { $in: [today, tomorrow] },
    $or: [{ posterId: userId }, { "acceptedUsers.userId": userId }],
  });

  for (const post of upcoming) {
    const exists = await MmNotification.findOne({ userId, type: "reminder", postId: post._id });
    if (!exists) {
      await MmNotification.create({
        userId,
        type: "reminder",
        title: "Upcoming meetup reminder",
        message: `"${post.title}" is scheduled for ${post.eventDate} at ${post.eventTime} (${post.area}).`,
        postId: post._id,
      });
    }
  }
}

// This function returns the logged-in user's notifications and unread count.
export async function getNotifications(req, res) {
  await ensureMeetupReminders(req.user.id);
  const notifications = await MmNotification.find({ userId: req.user.id }).sort({ createdAt: -1 }).limit(50);
  const unreadCount = notifications.filter((n) => !n.read).length;
  res.json({ notifications, unreadCount });
}

// This function marks one notification as read for the logged-in user.
export async function markNotificationRead(req, res) {
  if (!isValidId(req.params.id)) return res.status(404).json({ message: "Notification not found" });
  const item = await MmNotification.findOneAndUpdate(
    { _id: req.params.id, userId: req.user.id },
    { read: true },
    { returnDocument: "after" }
  );
  if (!item) return res.status(404).json({ message: "Notification not found" });
  res.json(item);
}

// This function marks all notifications as read for the logged-in user.
export async function markAllNotificationsRead(req, res) {
  await MmNotification.updateMany({ userId: req.user.id, read: false }, { read: true });
  res.json({ message: "All notifications marked as read" });
}
// ===== FEATURE: MM in-app notifications and meetup reminders - END =====
