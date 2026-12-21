// This component renders the Study Section navigation tabs and live topic/bookmark counts.
import { useEffect, useState } from "react";
import { getStudyAuth, studyApi } from "../api";
import { isStudyOrCampusAdmin } from "../utils";

// Displays navigation tabs across All topics, Resolved library, Bookmarks, Resources, and My topics.
export default function StudyTabs({ active, refreshKey }) {
  const { user } = getStudyAuth();
  const isAdmin = isStudyOrCampusAdmin(user);
  const [counts, setCounts] = useState({});

  useEffect(() => {
    let live = true;
    Promise.all([
      studyApi.topics({ limit: 1 }).then((r) => r.total),
      studyApi.topics({ limit: 1, status: "Resolved" }).then((r) => r.total),
      studyApi.bookmarks().then((r) => r.total),
      studyApi.resources({}).then((r) => r.total),
      studyApi.notifications({ limit: 1 }).then((r) => r.unreadCount || 0).catch(() => 0),
    ])
      .then(([all, resolved, bookmarks, resources, unread]) => {
        if (live) setCounts({ all, resolved, bookmarks, resources, unread });
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [refreshKey]);

  const tabs = [
    { key: "all", label: "All topics", href: "#/", count: counts.all },
    { key: "resolved", label: "Resolved library", href: "#/resolved", count: counts.resolved },
    { key: "bookmarks", label: "Bookmarks", href: "#/?tab=bookmarks", count: counts.bookmarks },
    { key: "resources", label: "Resources", href: "#/resources", count: counts.resources },
    { key: "wallet", label: "Balance & Ledger", href: "#/wallet" },
    { key: "consultations", label: "Consultations", href: "#/consultations" },
    { key: "bookings", label: "Sessions", href: "#/bookings" },
    { key: "disputes", label: isAdmin ? "Disputes (Admin)" : "Disputes", href: "#/disputes" },
    { key: "notifications", label: "Alerts", href: "#/notifications", count: counts.unread, bell: true },
    { key: "mine", label: "My topics", href: "#/?tab=mine" },
  ];

  return (
    <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <div className="flex min-w-max gap-1 border-b border-kd-line">
        {tabs.map((tab) => (
          <a
            key={tab.key}
            href={tab.href}
            className={`-mb-px flex items-center gap-1.5 border-b-2 px-3 py-2.5 text-sm font-medium ${
              active === tab.key ? "border-kd-ink text-kd-ink" : "border-transparent text-kd-mute hover:text-kd-ink"
            }`}
          >
            {tab.bell && (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4 shrink-0" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.4-1.4A2 2 0 0 1 18 14.2V11a6 6 0 1 0-12 0v3.2a2 2 0 0 1-.6 1.4L4 17h5m6 0a3 3 0 1 1-6 0h6Z" />
              </svg>
            )}
            {tab.label}
            {tab.count !== undefined && (
              <span
                className={`rounded-md px-1.5 text-xs tabular-nums ${
                  tab.bell && tab.count > 0 ? "bg-indigo-600 text-white font-semibold" : "bg-neutral-100 text-kd-mute"
                }`}
              >
                {tab.count}
              </span>
            )}
          </a>
        ))}
      </div>
    </div>
  );
}
