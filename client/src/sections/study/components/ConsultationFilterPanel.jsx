// This component renders a separate collapsible filter dropdown for Consultation Meeting options.
import { stBtnGhost, stBtnSm, stCard } from "../utils";

// Displays consultation meeting filter choices and quick links to private consultations and slot booking.
export default function ConsultationFilterPanel({ consultation, onUpdate }) {
  const options = [
    { value: "", title: "All topics", desc: "Show topics regardless of consultation availability." },
    { value: "available", title: "Consultation meeting available", desc: "Show topics where the author or helper has open booking slots." },
  ];

  return (
    <div className={`${stCard} p-5`}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-semibold">Consultation Meeting Filter</h2>
        {consultation && (
          <button type="button" onClick={() => onUpdate({ consultation: "" })} className="text-sm font-medium text-indigo-600 hover:underline">
            Clear
          </button>
        )}
      </div>
      <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
        {options.map((opt) => {
          const active = consultation === opt.value;
          return (
            <button
              key={opt.value || "all"}
              type="button"
              onClick={() => onUpdate({ consultation: opt.value })}
              className={`rounded-xl border p-3 text-left transition ${
                active ? "border-indigo-600 bg-indigo-50/60 ring-1 ring-indigo-600/20" : "border-kd-line bg-white hover:bg-neutral-50"
              }`}
            >
              <p className="text-sm font-semibold">{opt.title}</p>
              <p className="mt-0.5 text-xs text-kd-mute">{opt.desc}</p>
            </button>
          );
        })}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-kd-line pt-3 text-xs">
        <span className="text-kd-mute">Manage meetings:</span>
        <a href="#/consultations" className={`${stBtnGhost} ${stBtnSm}`}>1-to-1 Consultations</a>
        <a href="#/bookings" className={`${stBtnGhost} ${stBtnSm}`}>Sessions &amp; Availability</a>
      </div>
    </div>
  );
}
