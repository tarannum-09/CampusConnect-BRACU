// This modal lets a helper apply to help on any Paid or Unpaid Study Section topic.
import { useState } from "react";
import { studyApi } from "../api";
import { stBtnGhost, stBtnPrimary, stInput } from "../utils";
import { ErrorBox, TypePill } from "./shared";

// Renders a modal for sending a helper application to the topic poster.
export default function ApplyModal({ topic, onClose, onApplied }) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  // Submits the helper application to /api/study/topics/:id/apply.
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await studyApi.apply(topic._id, message.trim() || undefined);
      onApplied?.(res.message);
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4" onClick={onClose}>
      <form onSubmit={submit} onClick={(e) => e.stopPropagation()} className="w-full max-w-lg rounded-t-2xl bg-white p-5 shadow-xl sm:rounded-2xl sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold">Offer to help</h2>
            <p className="mt-0.5 text-sm text-kd-mute">The poster compares applicants and accepts one helper.</p>
          </div>
          <button type="button" onClick={onClose} className="text-sm font-semibold text-kd-mute hover:text-kd-ink" aria-label="Close">✕</button>
        </div>

        <div className="mt-4 rounded-xl bg-neutral-50 p-3">
          <div className="mb-1 flex items-center gap-2 text-xs font-semibold text-kd-mute">
            {topic.course} <TypePill type={topic.requestType} budget={topic.budget} />
          </div>
          <p className="text-sm font-medium">{topic.title}</p>
          {topic.requestType === "Paid" && topic.minTrust > 0 && (
            <p className="mt-1.5 text-xs text-kd-mute">Requires trust score {topic.minTrust}+</p>
          )}
        </div>

        <label className="mt-4 block text-sm font-medium" htmlFor="apply-msg">Message to the poster</label>
        <textarea
          id="apply-msg"
          autoFocus
          rows={4}
          maxLength={500}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Explain how you can help with this topic."
          className={`${stInput} mt-1.5 resize-none`}
        />
        <p className="mt-1 text-right text-xs text-kd-mute">{message.length}/500</p>
        <ErrorBox error={error} className="mt-2" />

        <div className="mt-4 flex justify-end gap-2">
          <button type="button" onClick={onClose} className={stBtnGhost}>Cancel</button>
          <button disabled={busy} className={stBtnPrimary}>{busy ? "Sending…" : "Send application"}</button>
        </div>
      </form>
    </div>
  );
}
