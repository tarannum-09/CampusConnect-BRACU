// This screen lists Study escrow disputes for admins to resolve and for participants to track.
import { useEffect, useState } from "react";
import { getStudyAuth, studyApi } from "../api";
import { isStudyOrCampusAdmin, stBtnGhost, stBtnSm, stCard, stChip, taka, timeAgo } from "../utils";
import DisputeResolveForm from "./DisputeResolveForm";
import ProfileTrigger from "./ProfileTrigger";
import { Breadcrumb, CourseChip, Empty, ErrorBox, Notice, Spinner } from "./shared";
import StudyTabs from "./StudyTabs";

const RESOLUTION_LABELS = {
  full_refund: "Poster is right (Full Refund)",
  partial_split: "Dissolved into X : Y %",
  release: "Helper is right (Released to Helper)",
};

// Displays Open/Resolved disputes with admin resolution controls and evidence review.
export default function Disputes() {
  const { user } = getStudyAuth();
  const isAdmin = isStudyOrCampusAdmin(user);
  const [filter, setFilter] = useState("");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState(null);
  const [error, setError] = useState(null);

  // Loads disputes matching the selected status filter.
  async function loadDisputes(msg) {
    if (msg) setNotice(msg);
    setLoading(true);
    try {
      const res = await studyApi.disputes(filter ? { status: filter } : {});
      setItems(res.disputes);
      setError(null);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadDisputes(); }, [filter]);

  return (
    <div>
      <Breadcrumb items={[{ label: "Study", to: "#/" }, { label: "Disputes" }]} />
      <h1 className="text-3xl font-bold tracking-tight">{isAdmin ? "Disputes (Admin)" : "My Disputes"}</h1>
      <p className="mt-1 text-sm text-kd-mute">
        {isAdmin
          ? "Review submitted evidence and settle frozen SSLCOMMERZ escrows with atomic refunds, splits, or releases."
          : "Track disputes you raised or are involved in. Frozen escrow awaits admin review."}
      </p>

      <div className="mt-6"><StudyTabs active="disputes" /></div>

      <div className="mt-4 flex flex-wrap gap-2">
        {["", "Open", "Resolved"].map((status) => (
          <button
            key={status || "all"}
            type="button"
            onClick={() => setFilter(status)}
            className={`${stBtnGhost} ${stBtnSm} ${filter === status ? "border-kd-ink bg-kd-ink text-white hover:bg-kd-ink" : ""}`}
          >
            {status || "All"}
          </button>
        ))}
      </div>

      {notice && <Notice className="mt-4">{notice}</Notice>}
      <ErrorBox error={error} className="mt-4" />

      <div className="mt-6 space-y-4">
        {loading && <Spinner />}
        {!loading && items.length === 0 && (
          <Empty title="No disputes found">
            {filter ? `There are no ${filter.toLowerCase()} disputes right now.` : "No escrow disputes have been raised."}
          </Empty>
        )}
        {!loading && items.map((d) => (
          <article key={d._id} className={`${stCard} space-y-3 p-5`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                {d.topic?.course && <CourseChip code={d.topic.course} />}
                <span className={`${stChip} ${d.status === "Open" ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700"}`}>{d.status}</span>
                {d.escrow?.amount > 0 && <span className={`${stChip} bg-sky-50 text-sky-700`}>{taka(d.escrow.amount)}</span>}
              </div>
              <span className="text-xs text-kd-mute">{timeAgo(d.createdAt)}</span>
            </div>

            <div>
              {d.topic ? (
                <a href={`#/topics/${d.topic._id}`} className="text-base font-semibold text-indigo-700 hover:underline">{d.topic.title}</a>
              ) : <p className="text-base font-semibold">Disputed Topic</p>}
              <p className="mt-1 text-xs text-kd-mute">
                Raised by <ProfileTrigger user={d.raisedBy} topicId={d.topic?._id}><b>{d.raisedBy?.name || "User"}</b></ProfileTrigger> against <ProfileTrigger user={d.againstUser} topicId={d.topic?._id}><b>{d.againstUser?.name || "User"}</b></ProfileTrigger>
                {d.escrow?.tranId && ` · SSLCOMMERZ ${d.escrow.tranId}`}
              </p>
            </div>

            <div className="space-y-1 text-sm">
              <p><b>Reason:</b> {d.reason}</p>
              {d.evidence && <p className="whitespace-pre-wrap text-xs text-kd-mute"><b>Evidence:</b> {d.evidence}</p>}
            </div>

            {d.status === "Resolved" && (
              <div className="rounded-xl bg-neutral-50 px-3.5 py-2.5 text-xs">
                <b>Resolution:</b> {RESOLUTION_LABELS[d.resolution] || d.resolution}
                {d.resolution === "partial_split" && ` (Seeker ${d.seekerPercent}% / Helper ${d.helperPercent}%)`}
                {d.escrow?.commissionAmount > 0 && ` · Commission ${taka(d.escrow.commissionAmount)} (${d.escrow.commissionPercent}%)`}
                {d.adminNote && <p className="mt-1 text-kd-mute"><b>Admin note:</b> {d.adminNote}</p>}
              </div>
            )}

            {isAdmin && d.status === "Open" && <DisputeResolveForm dispute={d} onResolved={loadDisputes} />}
          </article>
        ))}
      </div>
    </div>
  );
}
