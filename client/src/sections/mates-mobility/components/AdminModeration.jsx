// This component lets section or campus admins review safety reports, remove posts, or suspend users.
import { useState } from "react";

export default function AdminModeration({ reports, onResolve }) {
  const [notes, setNotes] = useState({});

  // This function updates the admin resolution note typed for one report row.
  function setNote(id, value) {
    setNotes({ ...notes, [id]: value });
  }

  return (
    <section className="rounded-3xl border border-kd-line bg-white p-6">
      <h2 className="text-xl font-bold">Safety Reports & Moderation</h2>
      <p className="mt-1 text-xs text-kd-mute">Admins can dismiss reports, remove unsafe posts, or suspend Mates & Mobility accounts.</p>

      <div className="mt-4 space-y-3">
        {reports.length === 0 && <p className="rounded-2xl bg-neutral-50 p-4 text-sm text-kd-mute">No reports submitted.</p>}
        {reports.map((rep) => (
          <div key={rep._id} className="space-y-3 rounded-2xl border border-kd-line p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-900">{rep.targetType}</span>
                <span className="ml-2 text-sm font-bold">{rep.targetLabel}</span>
              </div>
              <span className="rounded-full bg-neutral-100 px-3 py-1 text-xs font-semibold">{rep.status}</span>
            </div>
            <p className="text-sm">
              <span className="font-semibold">Reason:</span> {rep.reason} {rep.details ? `— ${rep.details}` : ""}
            </p>
            <p className="text-xs text-kd-mute">Reported by {rep.reporterName}</p>

            {rep.status === "Pending" && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <input
                  placeholder="Optional resolution note"
                  value={notes[rep._id] || ""}
                  onChange={(e) => setNote(rep._id, e.target.value)}
                  className="min-h-9 flex-1 rounded-xl border border-kd-line px-3 text-xs"
                />
                <button type="button" onClick={() => onResolve(rep._id, "dismiss", notes[rep._id] || "")} className="rounded-full border border-kd-line px-3 py-1.5 text-xs font-semibold">
                  Dismiss
                </button>
                {rep.targetPostId && (
                  <button type="button" onClick={() => onResolve(rep._id, "remove_post", notes[rep._id] || "")} className="rounded-full border border-amber-300 px-3 py-1.5 text-xs font-semibold text-amber-900">
                    Remove Post
                  </button>
                )}
                <button type="button" onClick={() => onResolve(rep._id, "suspend_user", notes[rep._id] || "")} className="rounded-full bg-kd-red-deep px-3 py-1.5 text-xs font-semibold text-white">
                  Suspend Account
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
