// This component renders the Study Section navigation tabs and live topic/bookmark counts.
import { useEffect, useState } from "react";
import { studyApi } from "../api";

// Displays navigation tabs across All topics, Resolved library, Bookmarks, Resources, and My topics.
export default function StudyTabs({ active, refreshKey }) {
  const [counts, setCounts] = useState({});

  useEffect(() => {
    let live = true;
    Promise.all([
      studyApi.topics({ limit: 1 }).then((r) => r.total),
      studyApi.topics({ limit: 1, status: "Resolved" }).then((r) => r.total),
      studyApi.bookmarks().then((r) => r.total),
      studyApi.resources({}).then((r) => r.total),
    ])
      .then(([all, resolved, bookmarks, resources]) => {
        if (live) setCounts({ all, resolved, bookmarks, resources });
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
            {tab.label}
            {tab.count !== undefined && (
              <span className="rounded-md bg-neutral-100 px-1.5 text-xs text-kd-mute tabular-nums">{tab.count}</span>
            )}
          </a>
        ))}
      </div>
    </div>
  );
}
