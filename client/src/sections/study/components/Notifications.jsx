// This screen displays Study Section notifications, unread actions, channel preferences, and logs.
import { useEffect, useState } from "react";
import { studyApi } from "../api";
import { stBtnGhost, stBtnPrimary, stBtnSm, stCard, stChip, timeAgo } from "../utils";
import NotificationLogs from "./NotificationLogs";
import NotificationPrefs from "./NotificationPrefs";
import { Breadcrumb, Empty, ErrorBox, Notice, Spinner } from "./shared";
import StudyTabs from "./StudyTabs";

const TYPE_STYLES = {
  claim: "bg-blue-50 text-blue-700",
  quote: "bg-amber-50 text-amber-800",
  reply: "bg-emerald-50 text-emerald-700",
  payment: "bg-sky-50 text-sky-700",
  session: "bg-violet-50 text-violet-700",
  reminder: "bg-indigo-50 text-indigo-700",
  dispute: "bg-red-50 text-red-700",
};

const FILTER_TYPES = ["", "claim", "quote", "reply", "payment", "session", "reminder", "dispute"];

// Renders the #/notifications page with Inbox, Preferences, and Delivery log views.
export default function Notifications() {
  const [view, setView] = useState("inbox");
  const [typeFilter, setTypeFilter] = useState("");
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  // Loads notifications (and syncs upcoming session reminders on the server).
  async function loadInbox(selectedType = typeFilter) {
    setLoading(true);
    try {
      const res = await studyApi.notifications(selectedType ? { type: selectedType } : undefined);
      setItems(res.notifications || []);
      setUnreadCount(res.unreadCount || 0);
      setError(null);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadInbox(typeFilter); }, [typeFilter]);

  // Marks one notification as read and updates the unread badge count.
  async function handleReadOne(item) {
    if (item.read) return;
    try {
      const res = await studyApi.markNotificationRead(item._id);
      setItems((prev) => prev.map((n) => (n._id === item._id ? { ...n, read: true } : n)));
      setUnreadCount(res.unreadCount ?? Math.max(0, unreadCount - 1));
      setRefreshKey((k) => k + 1);
    } catch (err) {
      setError(err);
    }
  }

  // Marks every unread notification for this user as read.
  async function handleReadAll() {
    setError(null);
    try {
      const res = await studyApi.markAllNotificationsRead();
      setItems((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);
      setNotice(res.message || "All notifications marked as read.");
      setRefreshKey((k) => k + 1);
    } catch (err) {
      setError(err);
    }
  }

  return (
    <div>
      <Breadcrumb items={[{ label: "Study", to: "#/" }, { label: "Notifications" }]} />
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Notifications</h1>
          <p className="mt-1 text-sm text-kd-mute">Claims, quotes, replies, escrow payments, reminders, and delivery status log.</p>
        </div>
        {view === "inbox" && unreadCount > 0 && (
          <button type="button" onClick={handleReadAll} className={`${stBtnPrimary} ${stBtnSm}`}>Mark all read ({unreadCount})</button>
        )}
      </div>

      <div className="mt-6"><StudyTabs active="notifications" refreshKey={refreshKey} /></div>

      <div className="mt-5 flex flex-wrap gap-2">
        {[["inbox", `Inbox (${unreadCount} unread)`], ["prefs", "Channel toggles"], ["logs", "Delivery log"]].map(([key, label]) => (
          <button key={key} type="button" onClick={() => setView(key)} className={`${stBtnGhost} ${stBtnSm} ${view === key ? "border-indigo-600 bg-indigo-50 text-indigo-700" : ""}`}>
            {label}
          </button>
        ))}
      </div>

      {notice && <Notice className="mt-4">{notice}</Notice>}
      <ErrorBox error={error} className="mt-4" />

      {view === "inbox" && (
        <div className="mt-4 space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {FILTER_TYPES.map((t) => (
              <button key={t || "all"} type="button" onClick={() => setTypeFilter(t)} className={`${stBtnGhost} ${stBtnSm} ${typeFilter === t ? "border-kd-ink text-kd-ink" : ""}`}>
                {t ? t.charAt(0).toUpperCase() + t.slice(1) : "All"}
              </button>
            ))}
          </div>
          {loading && <Spinner label="Loading notifications…" />}
          {!loading && items.length === 0 && <Empty title="No notifications yet">Updates from claims, quotes, replies, payments, and sessions appear here.</Empty>}
          {!loading && items.length > 0 && (
            <div className="space-y-2.5">
              {items.map((item) => (
                <div key={item._id} className={`${stCard} flex flex-wrap items-start justify-between gap-3 p-4 ${item.read ? "opacity-80" : "border-indigo-300 bg-indigo-50/30"}`}>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {!item.read && <span className="h-2 w-2 rounded-full bg-indigo-600" aria-label="Unread" />}
                      <span className={`${stChip} ${TYPE_STYLES[item.type] || TYPE_STYLES.reply}`}>{item.type}</span>
                      <span className="text-sm font-semibold text-kd-ink">{item.title}</span>
                      <span className="text-xs text-kd-mute">{timeAgo(item.createdAt)}</span>
                    </div>
                    {item.message && <p className="mt-1 text-sm text-kd-mute">{item.message}</p>}
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {!item.read && <button type="button" onClick={() => handleReadOne(item)} className={`${stBtnGhost} ${stBtnSm}`}>Mark read</button>}
                    {item.link && <a href={item.link} onClick={() => handleReadOne(item)} className={`${stBtnGhost} ${stBtnSm}`}>Open</a>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {view === "prefs" && <div className="mt-4 max-w-xl"><NotificationPrefs /></div>}
      {view === "logs" && <div className="mt-4"><NotificationLogs refreshKey={refreshKey} /></div>}
    </div>
  );
}
