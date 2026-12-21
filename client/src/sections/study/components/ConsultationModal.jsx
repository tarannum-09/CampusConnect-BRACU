// This modal lets a student send a private consultation request to a Study helper.
import { useState } from "react";
import { studyApi } from "../api";
import { stBtnGhost, stBtnPrimary, stCard, stInput } from "../utils";
import { ErrorBox } from "./shared";

// Renders a dialog to send a consultation message optionally linked to a topic.
export default function ConsultationModal({ helper, topicId, onClose, onRequested }) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  // Submits POST /api/study/consultations with helperId, optional topicId, and message.
  async function handleSubmit(event) {
    event.preventDefault();
    const cleanMessage = message.trim();
    if (!cleanMessage) {
      setError("Please write a short message before sending.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const payload = { helperId: helper._id, message: cleanMessage };
      if (topicId) payload.topicId = topicId;
      const res = await studyApi.requestConsultation(payload);
      if (onRequested) onRequested(res.message);
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className={`${stCard} w-full max-w-md space-y-4 p-5`}>
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold">Request Consultation</h2>
            <p className="text-xs text-kd-mute">Send a private 1-to-1 request to <b>{helper.name}</b>.</p>
          </div>
          <button type="button" onClick={onClose} className="text-sm text-kd-mute hover:text-kd-ink">✕</button>
        </div>
        <ErrorBox error={error} />
        <form onSubmit={handleSubmit} className="space-y-3">
          <label className="block text-sm font-medium">
            What do you need help with?
            <textarea
              rows={3}
              required
              maxLength={1000}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Briefly explain the concept or question you'd like to discuss privately…"
              className={`${stInput} mt-1`}
            />
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className={stBtnGhost}>Cancel</button>
            <button type="submit" disabled={busy} className={stBtnPrimary}>
              {busy ? "Sending…" : "Send Request"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
