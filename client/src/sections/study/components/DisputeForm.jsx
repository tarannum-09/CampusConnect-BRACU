// This component renders the Raise Dispute form on Funded/Delivered topics and dispute status banners.
import { useState } from "react";
import { getStudyAuth, studyApi } from "../api";
import { isStudyOrCampusAdmin, stBtnGhost, stBtnPrimary, stChip, stInput, timeAgo } from "../utils";
import { ErrorBox } from "./shared";

const RESOLUTION_LABELS = {
  full_refund: "Full refund to seeker",
  partial_split: "Partial split",
  release: "Released to helper",
};

// Displays an expandable dispute form for participants, or the active/resolved dispute summary.
export default function DisputeForm({ topic, mine, selected, onChanged }) {
  const { user } = getStudyAuth();
  const isAdmin = isStudyOrCampusAdmin(user);
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [evidence, setEvidence] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const canRaise = (mine || selected) && ["Funded", "Delivered"].includes(topic.status);
  const dispute = topic.dispute;
  if (!canRaise && !dispute) return null;

  // Submits a new dispute to freeze held SSLCOMMERZ escrow for admin review.
  async function submitDispute(event) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await studyApi.raiseDispute(topic._id, { reason, evidence });
      setOpen(false);
      setReason("");
      setEvidence("");
      if (onChanged) await onChanged(res.message);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2 border-t border-kd-line pt-3">
      {dispute && dispute.status === "Open" && (
        <div className="rounded-xl border border-red-200 bg-red-50/70 px-3.5 py-2.5 text-xs text-red-900">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className={`${stChip} bg-red-100 text-red-800`}>Dispute Open · Escrow Frozen</span>
            {isAdmin && (
              <a href="#/disputes" className="font-semibold text-red-800 underline hover:text-red-950">
                Review &amp; Resolve &rarr;
              </a>
            )}
          </div>
          <p className="mt-1.5"><b>Reason:</b> {dispute.reason}</p>
          <p className="mt-0.5 text-red-700">Auto-release and confirmation are blocked until an admin resolves this dispute.</p>
        </div>
      )}

      {dispute && dispute.status === "Resolved" && (
        <div className="rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 py-2.5 text-xs text-kd-ink">
          <span className={`${stChip} bg-emerald-50 text-emerald-700`}>
            Dispute Resolved: {RESOLUTION_LABELS[dispute.resolution] || dispute.resolution}
          </span>
          {dispute.resolution === "partial_split" && (
            <span className="ml-2 text-kd-mute">Seeker {dispute.seekerPercent}% / Helper {dispute.helperPercent}%</span>
          )}
          {dispute.adminNote && <p className="mt-1 text-kd-mute"><b>Admin note:</b> {dispute.adminNote}</p>}
          {dispute.resolvedAt && <p className="mt-0.5 text-kd-mute">Resolved {timeAgo(dispute.resolvedAt)}</p>}
        </div>
      )}

      {canRaise && !open && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-kd-mute">Having an issue with delivery or scope? Freeze escrow for admin review.</p>
          <button type="button" onClick={() => setOpen(true)} className={`${stBtnGhost} text-red-600`}>
            Raise Dispute
          </button>
        </div>
      )}

      {canRaise && open && (
        <form onSubmit={submitDispute} className="space-y-3 rounded-xl border border-red-200 bg-red-50/40 p-3.5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-red-800">Raise Dispute</h3>
            <button type="button" onClick={() => setOpen(false)} className="text-xs text-kd-mute hover:text-kd-ink">Cancel</button>
          </div>
          <ErrorBox error={error} />
          <label className="block text-xs font-medium">
            Reason (required)
            <textarea rows={2} required maxLength={1000} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Explain what went wrong…" className={`${stInput} mt-1`} />
          </label>
          <label className="block text-xs font-medium">
            Evidence / links (optional)
            <textarea rows={2} maxLength={2000} value={evidence} onChange={(e) => setEvidence(e.target.value)} placeholder="Paste screenshot links, timestamps, or chat notes…" className={`${stInput} mt-1`} />
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className={stBtnGhost}>Cancel</button>
            <button type="submit" disabled={busy} className={stBtnPrimary}>
              {busy ? "Submitting…" : "Submit Dispute"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
