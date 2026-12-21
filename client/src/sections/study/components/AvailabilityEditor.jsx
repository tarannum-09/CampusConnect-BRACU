// This component lets helpers configure recurring weekly or specific-date consultation slots.
import { useEffect, useState } from "react";
import { studyApi } from "../api";
import { stBtnGhost, stBtnPrimary, stBtnSm, stCard, stInput } from "../utils";
import { ErrorBox, Notice } from "./shared";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const EMPTY_SLOT = { mode: "weekly", dayOfWeek: 1, date: "", startTime: "18:00", endTime: "20:00", slotMinutes: 30, active: true };

// Renders the helper's editable availability schedule saved via PUT /api/study/availability.
export default function AvailabilityEditor() {
  const [slots, setSlots] = useState([]);
  const [draft, setDraft] = useState(EMPTY_SLOT);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [notice, setNotice] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    studyApi.availability()
      .then((res) => setSlots((res.windows || []).map((w) => ({
        dayOfWeek: w.dayOfWeek,
        date: w.date || "",
        startTime: w.startTime,
        endTime: w.endTime,
        slotMinutes: w.slotMinutes,
        active: w.active !== false,
      }))))
      .catch(setError);
  }, []);

  // Adds a draft window to the local list after checking start/end times.
  function addWindow(event) {
    event.preventDefault();
    setError(null);
    if (draft.mode === "date" && !draft.date) return setError("Choose a date for this window.");
    if (draft.startTime >= draft.endTime) return setError("Start time must be earlier than end time.");
    const item = {
      dayOfWeek: draft.mode === "weekly" ? Number(draft.dayOfWeek) : null,
      date: draft.mode === "date" ? draft.date : "",
      startTime: draft.startTime,
      endTime: draft.endTime,
      slotMinutes: Number(draft.slotMinutes),
      active: true,
    };
    setSlots((prev) => [...prev, item]);
    setDirty(true);
    setNotice("Unsaved changes — click Save Schedule to publish.");
  }

  // Persists all availability windows to the backend.
  async function saveSchedule() {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await studyApi.saveAvailability(slots);
      setSlots(res.windows || []);
      setDirty(false);
      setNotice(res.message);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={`${stCard} space-y-4 p-5`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold">My Helper Availability</h2>
          <p className="text-xs text-kd-mute">Set weekly or dated windows so seekers can book conflict-free sessions.</p>
        </div>
        <button type="button" onClick={saveSchedule} disabled={busy} className={`${stBtnPrimary} ${stBtnSm}`}>
          {busy ? "Saving…" : dirty ? "Save Schedule *" : "Save Schedule"}
        </button>
      </div>
      {notice && <Notice>{notice}</Notice>}
      <ErrorBox error={error} />

      <form onSubmit={addWindow} className="grid gap-2 sm:grid-cols-6">
        <select value={draft.mode} onChange={(e) => setDraft((d) => ({ ...d, mode: e.target.value }))} className={stInput}>
          <option value="weekly">Weekly</option>
          <option value="date">Specific date</option>
        </select>
        {draft.mode === "weekly" ? (
          <select value={draft.dayOfWeek} onChange={(e) => setDraft((d) => ({ ...d, dayOfWeek: e.target.value }))} className={stInput}>
            {DAYS.map((name, idx) => <option key={name} value={idx}>{name}</option>)}
          </select>
        ) : (
          <input type="date" required value={draft.date} onChange={(e) => setDraft((d) => ({ ...d, date: e.target.value }))} className={stInput} />
        )}
        <input type="time" required value={draft.startTime} onChange={(e) => setDraft((d) => ({ ...d, startTime: e.target.value }))} className={stInput} />
        <input type="time" required value={draft.endTime} onChange={(e) => setDraft((d) => ({ ...d, endTime: e.target.value }))} className={stInput} />
        <select value={draft.slotMinutes} onChange={(e) => setDraft((d) => ({ ...d, slotMinutes: e.target.value }))} className={stInput}>
          {[15, 30, 45, 60, 90].map((m) => <option key={m} value={m}>{m} min</option>)}
        </select>
        <button type="submit" className={stBtnGhost}>Add</button>
      </form>

      {slots.length === 0 ? (
        <p className="text-xs text-kd-mute">No availability windows set yet.</p>
      ) : (
        <ul className="divide-y divide-kd-line text-sm">
          {slots.map((slot, idx) => (
            <li key={idx} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <span>
                <b>{slot.date || DAYS[slot.dayOfWeek]}</b> · {slot.startTime}–{slot.endTime} ({slot.slotMinutes} min)
                {!slot.active && <span className="ml-2 text-xs text-kd-mute">(Paused)</span>}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSlots((prev) => prev.map((s, i) => (i === idx ? { ...s, active: !s.active } : s)));
                    setDirty(true);
                    setNotice("Unsaved changes — click Save Schedule to publish.");
                  }}
                  className={`${stBtnGhost} ${stBtnSm}`}
                >
                  {slot.active ? "Pause" : "Resume"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSlots((prev) => prev.filter((_, i) => i !== idx));
                    setDirty(true);
                    setNotice("Unsaved changes — click Save Schedule to publish.");
                  }}
                  className={`${stBtnGhost} ${stBtnSm} text-red-600`}
                >
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
