// This component renders the admin form to resolve an Open Study escrow dispute.
import { useState } from "react";
import { studyApi } from "../api";
import { stBtnPrimary, stInput, taka } from "../utils";
import { ErrorBox } from "./shared";

// Lets an admin choose Full Refund, Partial Split, or Release for a disputed escrow.
export default function DisputeResolveForm({ dispute, onResolved }) {
  const [resolution, setResolution] = useState("full_refund");
  const [seekerPercent, setSeekerPercent] = useState(50);
  const [adminNote, setAdminNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const helperPercent = Math.max(0, Math.min(100, 100 - Number(seekerPercent || 0)));
  const escrowAmount = dispute.escrow?.amount || 0;

  // Submits the admin's resolution decision to PATCH /api/study/disputes/:id/resolve.
  async function submitResolution(event) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const payload = {
        resolution,
        adminNote,
        ...(resolution === "partial_split" && { seekerPercent: Number(seekerPercent), helperPercent }),
      };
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
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-xs font-medium">
          Decision
          <select value={resolution} onChange={(e) => setResolution(e.target.value)} className={`${stInput} mt-1`}>
            <option value="full_refund">Full Refund (helper loses -2 trust)</option>
            <option value="partial_split">Partial Split (no trust penalty)</option>
            <option value="release">Release to Helper (seeker loses -2 trust)</option>
          </select>
        </label>
        {resolution === "partial_split" && (
          <label className="text-xs font-medium">
            Seeker % (Helper gets {helperPercent}%)
            <input
              type="number"
              min="0"
              max="100"
              step="1"
              required
              value={seekerPercent}
              onChange={(e) => setSeekerPercent(Math.max(0, Math.min(100, Number(e.target.value || 0))))}
              className={`${stInput} mt-1`}
            />
          </label>
        )}
      </div>
      <label className="block text-xs font-medium">
        Admin note (optional)
        <input
          maxLength={1000}
          value={adminNote}
          onChange={(e) => setAdminNote(e.target.value)}
          placeholder="Short rationale visible to both parties…"
          className={`${stInput} mt-1`}
        />
      </label>
      <div className="flex justify-end">
        <button type="submit" disabled={busy} className={stBtnPrimary}>
          {busy ? "Settling…" : "Resolve & Settle Escrow"}
        </button>
      </div>
    </form>
  );
}
