// This component displays the Study Section in-app and SMS delivery log table.
import { useEffect, useState } from "react";
import { getStudyAuth, studyApi } from "../api";
import { stBtnGhost, stBtnSm, stCard, stChip, timeAgo } from "../utils";
import { Empty, ErrorBox, Spinner } from "./shared";

const LOG_STATUS_STYLE = {
  sent: "bg-emerald-50 text-emerald-700",
  failed: "bg-red-50 text-red-700",
  skipped_disabled: "bg-gray-100 text-gray-600",
};

// Renders filterable notification delivery logs from st_notification_logs.
export default function NotificationLogs({ refreshKey }) {
  const { user } = getStudyAuth();
  const isAdmin = ["admin", "campus_admin"].includes(user?.role);
  const [channel, setChannel] = useState("");
  const [scope, setScope] = useState("mine");
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let live = true;
    setLoading(true);
    studyApi.notificationLogs({ channel, ...(isAdmin && scope === "all" ? { scope: "all" } : {}) })
      .then((res) => { if (live) { setLogs(res.logs || []); setError(null); } })
      .catch((err) => { if (live) setError(err); })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [channel, scope, refreshKey, isAdmin]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {["", "in_app", "sms"].map((item) => (
            <button
              key={item || "all"}
              type="button"
              onClick={() => setChannel(item)}
              className={`${stBtnGhost} ${stBtnSm} ${channel === item ? "border-indigo-600 text-indigo-700" : ""}`}
            >
              {item === "" ? "All channels" : item === "in_app" ? "In-app" : "SMS"}
            </button>
          ))}
        </div>
        {isAdmin && (
          <button type="button" onClick={() => setScope((s) => (s === "all" ? "mine" : "all"))} className={`${stBtnGhost} ${stBtnSm}`}>
            {scope === "all" ? "Showing: All users" : "Showing: My logs"}
          </button>
        )}
      </div>

      <ErrorBox error={error} />
      {loading && <Spinner label="Loading delivery logs…" />}
      {!loading && logs.length === 0 && <Empty title="No delivery logs yet">Every in-app and SMS attempt is recorded here.</Empty>}

      {!loading && logs.length > 0 && (
        <div className={`${stCard} overflow-x-auto`}>
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead className="border-b border-kd-line bg-neutral-50 text-xs uppercase text-kd-mute">
              <tr>
                <th className="px-4 py-3">Channel</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Notification</th>
                <th className="px-4 py-3">Detail</th>
                <th className="px-4 py-3">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-kd-line">
              {logs.map((log) => (
                <tr key={log._id} className="align-top">
                  <td className="px-4 py-3 font-medium">{log.channel === "sms" ? "SMS" : "In-app"}</td>
                  <td className="px-4 py-3">
                    <span className={`${stChip} ${LOG_STATUS_STYLE[log.status] || LOG_STATUS_STYLE.skipped_disabled}`}>{log.status}</span>
                  </td>
                  <td className="px-4 py-3 text-kd-ink">{log.notification?.title || "—"}</td>
                  <td className="px-4 py-3 text-xs text-kd-mute">{log.providerMessage || "—"}</td>
                  <td className="px-4 py-3 text-xs text-kd-mute whitespace-nowrap">{timeAgo(log.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
