// This component lists Mates & Mobility in-app notifications and meetup reminders.
export default function NotificationsPanel({ notifications, onMarkRead, onMarkAllRead }) {
  return (
    <section className="rounded-3xl border border-kd-line bg-white p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">Notifications & Meetup Reminders</h2>
          <p className="text-xs text-kd-mute">Join requests, match decisions, new messages, and upcoming meetup alerts.</p>
        </div>
        {notifications.some((n) => !n.read) && (
          <button type="button" onClick={onMarkAllRead} className="rounded-full border border-kd-line px-4 py-2 text-xs font-semibold">
            Mark all as read
          </button>
        )}
      </div>

      <div className="mt-4 space-y-3">
        {notifications.length === 0 && (
          <p className="rounded-2xl bg-neutral-50 p-4 text-sm text-kd-mute">No notifications yet.</p>
        )}
        {notifications.map((item) => (
          <div
            key={item._id}
            className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 ${item.read ? "border-kd-line bg-white" : "border-emerald-200 bg-kd-green-tint/40"}`}
          >
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-neutral-100 px-2.5 py-0.5 text-[11px] font-semibold uppercase">{item.type}</span>
                <h3 className="text-sm font-bold">{item.title}</h3>
              </div>
              <p className="mt-1 text-sm text-kd-mute">{item.message}</p>
            </div>
            {!item.read && (
              <button type="button" onClick={() => onMarkRead(item._id)} className="rounded-full bg-kd-green-deep px-3 py-1.5 text-xs font-semibold text-white">
                Mark read
              </button>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
