// This component displays payment return banners, SSLCOMMERZ Fund Escrow checkout, and held escrow status.
import { useState } from "react";
import { studyApi } from "../api";
import { stBtnPrimary, stCard, stChip, stInput, taka, timeAgo } from "../utils";
import DeliveryControls from "./DeliveryControls";
import DisputeForm from "./DisputeForm";
import { ErrorBox, Notice } from "./shared";

const PAYMENT_MESSAGES = {
  success: { tone: "ok", text: "Payment verified! Funds are now held safely in escrow." },
  failed: { tone: "err", text: "Escrow payment failed or could not be verified. You can try again." },
  cancelled: { tone: "err", text: "Escrow payment was cancelled. No funds were charged." },
};

// Renders SSLCOMMERZ return alerts, the seeker's Fund Escrow form, and active escrow status.
export default function EscrowPanel({ topic, mine, selected, paymentResult, onChanged }) {
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  if (topic.requestType !== "Paid") return null;

  const banner = PAYMENT_MESSAGES[paymentResult];
  const amount = topic.escrow?.amount || topic.agreedPrice || topic.budget;
  const isFundedState = ["Funded", "Delivered", "Completed", "Disputed", "Refunded"].includes(topic.status);
  const canFund = mine && topic.status === "Assigned";
  const showCard = canFund || isFundedState || Boolean(banner);
  if (!showCard) return null;

  // Calls /api/study/topics/:id/fund and sends the browser to SSLCOMMERZ hosted checkout.
  async function startFunding(event) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await studyApi.fundTopic(topic._id, phone);
      window.location.assign(res.gatewayUrl);
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  }

  return (
    <section className={`${stCard} space-y-3 p-5`}>
      {banner && banner.tone === "ok" && <Notice>{banner.text}</Notice>}
      {banner && banner.tone === "err" && <ErrorBox error={banner.text} />}

      {isFundedState && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-kd-mute">Escrow Protection</p>
            <p className="mt-0.5 text-sm">
              <b>{taka(amount)}</b> {topic.status === "Refunded" ? "refunded" : topic.status === "Completed" ? "released" : "held in escrow"}
              {topic.escrow?.fundedAt && <span className="text-kd-mute"> · funded {timeAgo(topic.escrow.fundedAt)}</span>}
            </p>
          </div>
          <span className={`${stChip} bg-sky-50 text-sky-700`}>Hosted SSLCOMMERZ · {topic.status}</span>
        </div>
      )}

      {canFund && (
        <form onSubmit={startFunding} className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold">Fund Escrow ({taka(amount)})</h2>
              <p className="text-xs text-kd-mute">You will complete payment on the hosted SSLCOMMERZ page. Card/wallet details are never stored here.</p>
            </div>
            <span className={`${stChip} bg-amber-50 text-amber-800`}>Awaiting funding</span>
          </div>
          <ErrorBox error={error} />
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <label className="flex-1 text-sm font-medium">
              Mobile number (10-15 digits)
              <input type="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="017XXXXXXXX" className={`${stInput} mt-1`} />
            </label>
            <button type="submit" disabled={busy} className={stBtnPrimary}>
              {busy ? "Redirecting…" : `Fund Escrow · ${taka(amount)}`}
            </button>
          </div>
        </form>
      )}

      {!mine && selected && topic.status === "Assigned" && (
        <p className="text-sm text-kd-mute">Your quote was accepted for <b>{taka(amount)}</b>. Waiting for the poster to fund escrow.</p>
      )}

      <DeliveryControls topic={topic} mine={mine} selected={selected} onChanged={onChanged} />
      <DisputeForm topic={topic} mine={mine} selected={selected} onChanged={onChanged} />
    </section>
  );
}
