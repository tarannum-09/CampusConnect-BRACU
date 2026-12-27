// This screen lets a topic poster compare applicants by trust score and accept one helper.
import { useEffect, useState } from "react";
import { studyApi } from "../api";
import { courseName, stBtnGhost, stBtnPrimary, stBtnSm, stCard, stChip, timeAgo } from "../utils";
import { Avatar, Breadcrumb, Empty, ErrorBox, Notice, Spinner, TrustBar, TrustPill } from "./shared";
import ProfileTrigger from "./ProfileTrigger";

// Renders applicant cards sorted by trust score with expandable profile breakdown.
export default function Applicants({ id }) {
  const [topic, setTopic] = useState(null);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [profiles, setProfiles] = useState({});

  // Loads topic metadata and applicants sorted by trust score.
  async function load() {
    try {
      const [t, a] = await Promise.all([studyApi.topic(id), studyApi.applicants(id)]);
      setTopic(t.topic);
      setData(a);
    } catch (err) {
      setError(err);
    }
  }

  useEffect(() => { load(); }, [id]);

  // Accepts one applicant as the sole helper for this topic.
  async function selectHelper(app) {
    setBusyId(app.applicationId);
    setError(null);
    try {
      const res = await studyApi.selectApplicant(id, app.applicationId);
      setNotice(res.message);
      await load();
    } catch (err) {
      setError(err);
    } finally {
      setBusyId(null);
    }
  }

  // Toggles an applicant's detailed trust breakdown.
  async function toggleProfile(helperId) {
    if (profiles[helperId]) return setProfiles((prev) => ({ ...prev, [helperId]: null }));
    try {
      const trust = await studyApi.trust(helperId);
      setProfiles((prev) => ({ ...prev, [helperId]: trust }));
    } catch (err) {
      setError(err);
    }
  }

  if (error && !data) return <ErrorBox error={error} />;
  if (!data || !topic) return <Spinner />;
  const closed = ["Resolved", "Closed"].includes(topic.status);
  const hasAccepted = (topic.selectedHelpers || []).length > 0;

  return (
    <div>
      <Breadcrumb items={[{ label: "Study", to: "#/" }, { label: "My topics", to: "#/?tab=mine" }, { label: "Applicants" }]} />
      <h1 className="text-3xl font-bold tracking-tight">People who can help</h1>
      <p className="mt-1 text-sm text-kd-mute">Compare applicants by trust score and accept one helper.</p>
      {notice && <Notice className="mt-4">{notice}. <a href={`#/topics/${id}`} className="font-semibold underline">Open topic</a></Notice>}
      <ErrorBox error={error} className="mt-4" />

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section className={`${stCard} min-w-0 p-5 sm:p-6`}>
          <div className="flex items-center justify-between border-b border-kd-line pb-4">
            <h2 className="text-lg font-semibold">Applicants ({data.total})</h2>
            <span className="text-sm text-kd-mute">Sorted by trust rate</span>
          </div>
          {data.applicants.length === 0 ? (
            <div className="pt-5"><Empty title="No applicants yet">Helpers who click “I can help” appear here.</Empty></div>
          ) : (
            <ul className="divide-y divide-kd-line">
              {data.applicants.map((app) => {
                const profile = profiles[app.helper._id];
                return (
                  <li key={app.applicationId} className="py-5">
                    <div className="flex flex-col gap-4 sm:flex-row">
                      <ProfileTrigger user={app.helper} topicId={id} className="shrink-0">
                        <Avatar name={app.helper.name} size="lg" />
                      </ProfileTrigger>
                      <div className="min-w-0 flex-1">
                        <ProfileTrigger user={app.helper} topicId={id}>
                          <p className="text-base font-semibold">{app.helper.name}</p>
                        </ProfileTrigger>
                        <div className="mt-1"><TrustPill score={app.helper.trustScore} label={app.helper.trustLabel} /></div>
                        <p className="mt-2 text-sm">{app.message}</p>
                        <p className="mt-2 text-xs text-kd-mute">{app.helper.studentsHelped} completed · applied {timeAgo(app.appliedAt)}</p>
                      </div>
                      <div className="w-full shrink-0 sm:w-52">
                        <div className="rounded-xl bg-neutral-50 p-3.5">
                          <p className="text-[11px] font-semibold uppercase tracking-wide text-kd-mute">Trust rate</p>
                          <p className="mt-1 text-2xl font-bold tabular-nums">{app.helper.trustScore} / 100</p>
                          <TrustBar score={app.helper.trustScore} color="bg-emerald-500" className="mt-2" />
                        </div>
                        <div className="mt-2.5 grid grid-cols-2 gap-2">
                          <button type="button" onClick={() => toggleProfile(app.helper._id)} className={`${stBtnGhost} ${stBtnSm}`}>{profile ? "Hide" : "Breakdown"}</button>
                          {app.status === "Selected" && <span className={`${stBtnSm} inline-flex items-center justify-center rounded-lg bg-emerald-50 font-semibold text-emerald-700`}>✓ Accepted</span>}
                          {app.status === "Declined" && <span className={`${stBtnSm} inline-flex items-center justify-center rounded-lg bg-gray-100 font-semibold text-gray-600`}>Closed</span>}
                          {app.status === "Pending" && (
                            <button type="button" onClick={() => selectHelper(app)} disabled={closed || hasAccepted || busyId === app.applicationId} className={`${stBtnPrimary} ${stBtnSm}`}>
                              {busyId === app.applicationId ? "Accepting…" : "Accept"}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                    {profile && (
                      <div className="mt-4 rounded-xl border border-kd-line p-4 sm:ml-16">
                        <p className="text-sm">Reputation <b>{profile.reputation}</b> · Avg rating <b>{profile.avgRating} ★</b> · Best answers <b>{profile.acceptedAnswers}</b></p>
                        {profile.badges?.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1.5">{profile.badges.map((b) => <span key={b} className={`${stChip} bg-amber-50 text-amber-800`}>{b}</span>)}</div>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
        <aside className={`${stCard} h-fit p-5 sm:p-6`}>
          <h2 className="text-lg font-semibold">Your question</h2>
          <p className="mt-3 font-semibold">{topic.title}</p>
          <p className="mt-1 text-sm text-kd-mute">{topic.course}{courseName(topic.course) && ` · ${courseName(topic.course)}`}</p>
          <a href={`#/topics/${id}`} className="mt-3 inline-block text-sm font-medium text-indigo-600">Open topic</a>
          <div className="mt-5 rounded-xl bg-indigo-50 p-4 text-sm text-indigo-800">
            Only one helper can be accepted per topic. Once accepted, only that helper can answer.
          </div>
        </aside>
      </div>
    </div>
  );
}
