// This component displays booked Study sessions with meeting links, reschedule, and cancel actions.
import { useState } from "react";
import { getStudyAuth, studyApi } from "../api";
import { idOf, stBtnGhost, stBtnPrimary, stBtnSm, stCard, stChip, stInput, userIdOf } from "../utils";
import { Empty, ErrorBox } from "./shared";
import ProfileTrigger from "./ProfileTrigger";

const STATUS_STYLES = {
  Booked: "bg-emerald-50 text-emerald-700",
  Rescheduled: "bg-sky-50 text-sky-700",
  Cancelled: "bg-gray-100 text-gray-600",
};

// Renders the booked sessions list and inline reschedule/cancel controls.
export default function BookingsList({ bookings, onChanged }) {
  const { user } = getStudyAuth();
  const me = userIdOf(user);
  const [editingId, setEditingId] = useState(null);
  const [newStart, setNewStart] = useState("");
  const [duration, setDuration] = useState(30);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState(null);

  // Submits a reschedule request to PATCH /api/study/bookings/:id/reschedule.
  async function handleReschedule(event, booking) {
    event.preventDefault();
    const startDate = new Date(newStart);
    if (Number.isNaN(startDate.getTime())) return setError("Choose a valid date and time");
    if (startDate.getTime() <= Date.now()) return setError("New session time must be in the future");
    const endDate = new Date(startDate.getTime() + Number(duration) * 60000);
    setBusyId(booking._id);
    setError(null);
    try {
      const res = await studyApi.rescheduleBooking(booking._id, { startAt: startDate.toISOString(), endAt: endDate.toISOString() });
      setEditingId(null);
      if (onChanged) await onChanged(res.message);
    } catch (err) {
      setError(err);
    } finally {
      setBusyId(null);
    }
  }

  // Cancels a booked session via PATCH /api/study/bookings/:id/cancel.
  async function handleCancel(booking) {
    if (!window.confirm("Cancel this booked session?")) return;
    setBusyId(booking._id);
    setError(null);
    try {
      const res = await studyApi.cancelBooking(booking._id);
      if (onChanged) await onChanged(res.message);
    } catch (err) {
      setError(err);
    } finally {
      setBusyId(null);
    }
  }

  if (bookings.length === 0) {
    return <Empty title="No booked sessions yet">Accept a consultation and pick a slot to schedule your first session.</Empty>;
  }

  return (
    <div className="space-y-3">
      <ErrorBox error={error} />
      {bookings.map((b) => {
        const peer = idOf(b.seeker) === me ? b.helper : b.seeker;
        const active = b.status !== "Cancelled";
        return (
          <article key={b._id} className={`${stCard} space-y-2.5 p-4`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className={`${stChip} ${STATUS_STYLES[b.status] || STATUS_STYLES.Cancelled}`}>{b.status}</span>
                <span className={`${stChip} bg-neutral-100 text-kd-mute`}>
                  Calendar: {b.calendarStatus === "synced" ? "Synced" : b.calendarStatus === "failed" ? "Sync failed" : "Local only"}
                </span>
              </div>
              <span className="text-xs font-medium">{new Date(b.startAt).toLocaleString()}</span>
            </div>
            <p className="text-sm">With <ProfileTrigger user={peer}><b>{peer?.name || "User"}</b></ProfileTrigger> · ends {new Date(b.endAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</p>
            {b.meetingLink && active && (
              <a href={b.meetingLink} target="_blank" rel="noreferrer" className="inline-block text-xs font-semibold text-indigo-700 hover:underline">
                Join Google Meet →
              </a>
            )}
            {active && (
              <div className="flex flex-wrap gap-2 pt-1">
                <button type="button" onClick={() => { setEditingId(b._id); setNewStart(""); }} className={`${stBtnGhost} ${stBtnSm}`}>Reschedule</button>
                <button type="button" disabled={busyId === b._id} onClick={() => handleCancel(b)} className={`${stBtnGhost} ${stBtnSm} text-red-600`}>Cancel</button>
              </div>
            )}
            {editingId === b._id && (
              <form onSubmit={(e) => handleReschedule(e, b)} className="space-y-2 border-t border-kd-line pt-3">
                <p className="text-xs text-kd-mute">Choose any non-overlapping future slot (15–180 min) agreed with your session partner.</p>
                <div className="grid gap-2 sm:grid-cols-3">
                  <input type="datetime-local" required value={newStart} onChange={(e) => setNewStart(e.target.value)} className={stInput} />
                  <select value={duration} onChange={(e) => setDuration(e.target.value)} className={stInput}>
                    {[15, 30, 45, 60, 90].map((m) => <option key={m} value={m}>{m} min</option>)}
                  </select>
                  <div className="flex gap-2">
                    <button type="submit" disabled={busyId === b._id} className={`${stBtnPrimary} ${stBtnSm}`}>Save</button>
                    <button type="button" onClick={() => setEditingId(null)} className={`${stBtnGhost} ${stBtnSm}`}>Close</button>
                  </div>
                </div>
              </form>
            )}
          </article>
        );
      })}
    </div>
  );
}
