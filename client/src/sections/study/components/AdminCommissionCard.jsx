// This component lets Study Section admins view and update the escrow commission percentage.
import { useEffect, useState } from "react";
import { studyApi } from "../api";
import { stBtnPrimary, stCard, stChip, stInput } from "../utils";
import { ErrorBox, Notice } from "./shared";

// Displays the admin-only commission percentage form backed by st_settings.
export default function AdminCommissionCard({ onUpdated }) {
  const [value, setValue] = useState("10");
  const [source, setSource] = useState("env");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let live = true;
    studyApi.adminCommission()
      .then((res) => {
        if (!live) return;
        setValue(String(res.commissionPercent));
        setSource(res.source || "env");
      })
      .catch((err) => { if (live) setError(err); });
    return () => { live = false; };
  }, []);

  // Saves the updated commission rate to /api/study/admin/commission.
  async function saveCommission(event) {
    event.preventDefault();
    setBusy(true);
    setNotice(null);
    setError(null);
    try {
      const res = await studyApi.updateAdminCommission(Number(value));
      setValue(String(res.commissionPercent));
      setSource("settings");
      setNotice(res.message);
      if (onUpdated) onUpdated(res.commissionPercent);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={saveCommission} className={`${stCard} space-y-3 p-5`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold">Platform commission (Admin)</h2>
          <p className="text-xs text-kd-mute">Deducted from released SSLCOMMERZ escrow on confirmed deliveries (0–100%).</p>
        </div>
        <span className={`${stChip} bg-violet-50 text-violet-700`}>
          Source: {source === "settings" ? "Saved setting" : "Env default"}
        </span>
      </div>
      {notice && <Notice>{notice}</Notice>}
      <ErrorBox error={error} />
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <label className="w-full text-sm font-medium sm:max-w-[200px]">
          Commission (%)
          <input
            type="number"
            min="0"
            max="100"
            step="0.5"
            required
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className={`${stInput} mt-1`}
          />
        </label>
        <button type="submit" disabled={busy} className={stBtnPrimary}>
          {busy ? "Saving…" : "Save commission"}
        </button>
      </div>
    </form>
  );
}
