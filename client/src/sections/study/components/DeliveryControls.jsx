// This component renders helper Mark Delivered, seeker Confirm Delivery, and settlement summary controls.
import { useState } from "react";
import { studyApi } from "../api";
import { stBtnGhost, stBtnPrimary, stChip, taka, timeAgo } from "../utils";
import { ErrorBox } from "./shared";

const AUTO_CONFIRM_MS = 72 * 60 * 60 * 1000;

// Shows delivery actions on Funded/Delivered Paid topics and commission breakdown on Completed topics.
export default function DeliveryControls({ topic, mine, selected, onChanged }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  if (!["Funded", "Delivered", "Completed"].includes(topic.status)) return null;

  const autoConfirmReady =
    topic.status === "Delivered" &&
    topic.deliveredAt &&
    Date.now() - new Date(topic.deliveredAt).getTime() >= AUTO_CONFIRM_MS;

  // Marks a Funded topic Delivered as the accepted helper.
  async function markDelivered() {
    setBusy(true);
    setError(null);
    try {
      const res = await studyApi.deliverTopic(topic._id);
      if (onChanged) await onChanged(res.message);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  // Confirms delivery and atomically releases SSLCOMMERZ escrow minus admin commission.
  async function confirmDelivery() {
    const prompt = autoConfirmReady && !mine
      ? "Auto-confirm delivery and release escrowed funds to the helper?"
      : "Confirm the helper delivered the work and release escrowed funds?";
    if (!window.confirm(prompt)) return;
    setBusy(true);
    setError(null);
    try {
      const res = await studyApi.confirmDelivery(topic._id);
      if (onChanged) await onChanged(res.message);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2 border-t border-kd-line pt-3">
      <ErrorBox error={error} />

      {topic.status === "Funded" && selected && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-kd-mute">When your work is posted and complete, mark it Delivered so the poster can confirm and release funds.</p>
          <button type="button" onClick={markDelivered} disabled={busy} className={stBtnPrimary}>
            {busy ? "Updating…" : "Mark Delivered"}
          </button>
        </div>
      )}

      {topic.status === "Funded" && mine && (
        <p className="text-xs text-kd-mute">Escrow is funded via SSLCOMMERZ. Waiting for the accepted helper to mark work Delivered.</p>
      )}

      {topic.status === "Delivered" && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-0.5">
            <span className={`${stChip} bg-indigo-50 text-indigo-700`}>Delivered {timeAgo(topic.deliveredAt)}</span>
            <p className="text-xs text-kd-mute">
              {mine ? "Confirm delivery to release escrow minus platform commission (auto-confirms after 72h)." : "Waiting for the poster to confirm delivery (auto-confirms after 72h)."}
            </p>
          </div>
          {mine && (
            <button type="button" onClick={confirmDelivery} disabled={busy} className={stBtnPrimary}>
              {busy ? "Releasing…" : "Confirm Delivery"}
            </button>
          )}
          {!mine && selected && autoConfirmReady && (
            <button type="button" onClick={confirmDelivery} disabled={busy} className={stBtnGhost}>
              {busy ? "Releasing…" : "Auto-Confirm Release"}
            </button>
          )}
        </div>
      )}

      {topic.status === "Completed" && topic.escrow?.paymentStatus === "released" && (
        <div className="flex flex-wrap gap-x-5 gap-y-1 rounded-xl bg-emerald-50/70 px-3.5 py-2.5 text-xs text-emerald-900">
          <span>Gross escrow: <b>{taka(topic.escrow.amount)}</b></span>
          <span>Commission ({topic.escrow.commissionPercent}%): <b>{taka(topic.escrow.commissionAmount)}</b></span>
          <span>Released to helper: <b>{taka(topic.escrow.helperAmount)}</b></span>
          {topic.escrow.releasedAt && <span className="text-emerald-700">· {timeAgo(topic.escrow.releasedAt)}</span>}
        </div>
      )}
    </div>
  );
}
