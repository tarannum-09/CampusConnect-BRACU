// This component shows the topic poster who applied to help and lets them accept one helper.
import { useEffect, useState } from "react";
import { studyApi } from "../api";
import { stBtnPrimary, stBtnSm, stCard, stChip, timeAgo } from "../utils";
import { Avatar, ErrorBox, TrustPill } from "./shared";
import ProfileTrigger from "./ProfileTrigger";

// Renders the inline applicants list on TopicDetail for the topic poster.
export default function TopicApplicants({ topicId, hasAccepted, onAccepted }) {
  const [applicants, setApplicants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState(null);

  // Loads applicants sorted by trust score for this topic.
  async function loadApplicants() {
    try {
      const res = await studyApi.applicants(topicId);
      setApplicants(res.applicants || []);
      setError(null);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadApplicants();
  }, [topicId, hasAccepted]);

  // Accepts one applicant as the sole helper for this topic.
  async function accept(appId) {
    setBusyId(appId);
    setError(null);
    try {
      const res = await studyApi.selectApplicant(topicId, appId);
      await loadApplicants();
      await onAccepted?.(res.message);
    } catch (err) {
      setError(err);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className={`${stCard} p-5 sm:p-6`}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-kd-line pb-3">
        <div>
          <h2 className="text-lg font-semibold">Applicants ({applicants.length})</h2>
          <p className="text-xs text-kd-mute">Pick one helper from the list. Once accepted, only they can answer.</p>
        </div>
        <a href={`#/topics/${topicId}/applicants`} className="text-sm font-medium text-indigo-600 hover:underline">
          Full breakdown →
        </a>
      </div>

      <ErrorBox error={error} className="mt-3" />
      {loading && <p className="py-4 text-sm text-kd-mute">Loading applicants…</p>}
      {!loading && applicants.length === 0 && (
        <p className="py-4 text-sm text-kd-mute">No one has applied yet. Helpers who click “I can help” appear here.</p>
      )}

      <ul className="divide-y divide-kd-line">
        {applicants.map((app) => (
          <li key={app.applicationId} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-start gap-3">
              <ProfileTrigger user={app.helper} topicId={topicId} className="shrink-0">
                <Avatar name={app.helper.name} size="md" />
              </ProfileTrigger>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <ProfileTrigger user={app.helper} topicId={topicId}>
                    <span className="font-semibold">{app.helper.name}</span>
                  </ProfileTrigger>
                  <TrustPill score={app.helper.trustScore} label={app.helper.trustLabel} />
                </div>
                <p className="mt-1 text-sm text-gray-700">{app.message}</p>
                <p className="mt-1 text-xs text-kd-mute">{app.helper.studentsHelped} completed · {timeAgo(app.appliedAt)}</p>
              </div>
            </div>

            <div className="shrink-0">
              {app.status === "Selected" && <span className={`${stChip} bg-emerald-50 py-1 text-emerald-700`}>✓ Accepted</span>}
              {app.status === "Declined" && <span className={`${stChip} bg-gray-100 py-1 text-gray-600`}>Closed</span>}
              {app.status === "Pending" && !hasAccepted && (
                <button type="button" onClick={() => accept(app.applicationId)} disabled={busyId === app.applicationId} className={`${stBtnPrimary} ${stBtnSm}`}>
                  {busyId === app.applicationId ? "Accepting…" : "Accept helper"}
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
