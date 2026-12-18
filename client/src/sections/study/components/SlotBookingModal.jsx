// This modal lets a seeker pick an open slot from a helper's schedule and book a session.
import { useEffect, useState } from "react";
import { studyApi } from "../api";
import { stBtnGhost, stBtnPrimary, stBtnSm, stCard } from "../utils";
import { ErrorBox, Spinner } from "./shared";

// Renders upcoming open slots for a helper and submits POST /api/study/bookings.
export default function SlotBookingModal({ helper, consultationId, onClose, onBooked }) {
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busySlot, setBusySlot] = useState("");
  const [error, setError] = useState(null);

  useEffect(() => {
    studyApi.availability({ helperId: helper._id, days: 14 })
      .then((res) => setSlots(res.openSlots || []))
      .catch(setError)
      .finally(() => setLoading(false));
  }, [helper._id]);

  // Reserves the clicked slot atomically and links Google Calendar if configured.
  async function bookSlot(slot) {
    setBusySlot(slot.startAt);
    setError(null);
    try {
      const payload = { helperId: helper._id, startAt: slot.startAt, endAt: slot.endAt };
      if (consultationId) payload.consultationId = consultationId;
      const res = await studyApi.createBooking(payload);
      if (onBooked) onBooked(res.message);
    } catch (err) {
      setError(err);
      setBusySlot("");
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className={`${stCard} flex max-h-[80vh] w-full max-w-lg flex-col overflow-hidden p-5`}>
        <div className="flex items-start justify-between gap-2 pb-3">
          <div>
            <h2 className="text-lg font-semibold">Book a Session</h2>
            <p className="text-xs text-kd-mute">Choose an open slot with <b>{helper.name}</b>.</p>
          </div>
          <button type="button" onClick={onClose} className="text-sm text-kd-mute hover:text-kd-ink">✕</button>
        </div>
        <ErrorBox error={error} className="mb-3" />
        <div className="flex-1 space-y-2 overflow-y-auto">
          {loading && <Spinner label="Loading open slots…" />}
          {!loading && slots.length === 0 && (
            <p className="py-6 text-center text-sm text-kd-mute">This helper has no open slots in the next 14 days.</p>
          )}
          {!loading && slots.map((slot) => (
            <div key={slot.startAt} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-kd-line px-3.5 py-2.5 text-sm">
              <span>
                <b>{new Date(slot.startAt).toLocaleDateString()}</b>{" "}
                {new Date(slot.startAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}–
                {new Date(slot.endAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </span>
              <button type="button" disabled={Boolean(busySlot)} onClick={() => bookSlot(slot)} className={`${stBtnPrimary} ${stBtnSm}`}>
                {busySlot === slot.startAt ? "Booking…" : "Book"}
              </button>
            </div>
          ))}
        </div>
        <div className="flex justify-end pt-3">
          <button type="button" onClick={onClose} className={stBtnGhost}>Close</button>
        </div>
      </div>
    </div>
  );
}
