// This component renders the admin 3-option form to resolve an Open Study dispute.
import { useState } from "react";
import { studyApi } from "../api";
import { stBtnPrimary, stInput, taka } from "../utils";
import { ErrorBox } from "./shared";

const OPTIONS = [
  { value: "release", title: "Helper is right", desc: "Release escrow (minus commission) to helper. Poster loses -2 trust." },
  { value: "full_refund", title: "Poster is right", desc: "Refund 100% of escrow to poster. Helper loses -2 trust." },
  { value: "partial_split", title: "Dissolve into X : Y %", desc: "Split escrow between poster (X%) and helper (Y%). No trust penalty." },
];

// Clamps a percentage input safely between 0 and 100.
function clampPercent(raw) {
  const num = Number(raw);
  if (!Number.isFinite(num)) return 0;
  return Math.max(0, Math.min(100, Math.round(num)));
}

// Lets an admin choose Helper is right, Poster is right, or an X:Y percentage split.
export default function DisputeResolveForm({ dispute, onResolved }) {
  const [resolution, setResolution] = useState("release");
  const [posterPercent, setPosterPercent] = useState(50);
  const [adminNote, setAdminNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const helperPercent = 100 - posterPercent;
  const escrowAmount = Number(dispute.escrow?.amount || 0);
  const posterShare = Math.round(((escrowAmount * posterPercent) / 100) * 100) / 100;
  const helperShare = Math.round((escrowAmount - posterShare) * 100) / 100;

  // Submits the admin's resolution decision to PATCH /api/study/disputes/:id/resolve.
  async function submitResolution(event) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const payload = { resolution, adminNote };
      if (resolution === "partial_split") {
        payload.seekerPercent = posterPercent;
        payload.helperPercent = helperPercent;
      }
      const res = await studyApi.resolveDispute(dispute._id, payload);
      if (onResolved) await onResolved(res.message);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submitResolution} className="space-y-3 rounded-xl border border-kd-line bg-neutral-50/70 p-4">
      <h3 className="text-sm font-semibold">Resolve Dispute ({taka(escrowAmount)} held)</h3>
      <ErrorBox error={error} />
      <div className="grid gap-2.5 sm:grid-cols-3">
        {OPTIONS.map((opt) => {
          const active = resolution === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => setResolution(opt.value)}
              className={`rounded-xl border p-3 text-left transition ${
                active ? "border-indigo-600 bg-indigo-50 ring-1 ring-indigo-600/20" : "border-kd-line bg-white hover:bg-neutral-50"
              }`}
            >
              <p className="text-sm font-semibold">{opt.title}</p>
              <p className="mt-0.5 text-xs text-kd-mute">{opt.desc}</p>
            </button>
          );
        })}
      </div>

      {resolution === "partial_split" && (
        <div className="rounded-xl border border-indigo-200 bg-white p-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-medium">
              Poster % (X) — {taka(posterShare)}
              <input type="number" min="0" max="100" step="1" required value={posterPercent} onChange={(e) => setPosterPercent(clampPercent(e.target.value))} className={`${stInput} mt-1`} />
            </label>
            <label className="text-xs font-medium">
              Helper % (Y) — {taka(helperShare)} before commission
              <input type="number" min="0" max="100" step="1" required value={helperPercent} onChange={(e) => setPosterPercent(100 - clampPercent(e.target.value))} className={`${stInput} mt-1`} />
            </label>
          </div>
          <p className="mt-2 text-xs text-kd-mute">Split ratio: <b>{posterPercent}% : {helperPercent}%</b> (Poster : Helper, total 100%)</p>
        </div>
      )}

      <label className="block text-xs font-medium">
        Admin note (optional)
        <input maxLength={1000} value={adminNote} onChange={(e) => setAdminNote(e.target.value)} placeholder="Short rationale visible to both parties…" className={`${stInput} mt-1`} />
      </label>
      <div className="flex justify-end">
        <button type="submit" disabled={busy} className={stBtnPrimary}>{busy ? "Settling…" : "Resolve Dispute"}</button>
      </div>
    </form>
  );
}
