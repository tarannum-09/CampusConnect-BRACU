// This component lets an eligible helper submit a price quote on an Open Paid topic.
import { useState } from "react";
import { studyApi } from "../api";
import { stBtnPrimary, stCard, stChip, stInput, taka } from "../utils";
import { ErrorBox } from "./shared";

const QUOTE_CHIP = {
  Pending: "bg-amber-50 text-amber-800",
  Accepted: "bg-emerald-50 text-emerald-700",
  Closed: "bg-gray-100 text-gray-600",
};

// Displays the helper's submitted quote summary or a form to submit a new price quote.
export default function QuoteForm({ topic, onQuoted }) {
  const [price, setPrice] = useState(String(topic.budget || ""));
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  if (topic.viewerQuote) {
    const q = topic.viewerQuote;
    return (
      <section className={`${stCard} p-5`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold">Your quote</h2>
          <span className={`${stChip} ${QUOTE_CHIP[q.status] || QUOTE_CHIP.Closed}`}>{q.status}</span>
        </div>
        <p className="mt-2 text-sm">Offered <b>{taka(q.price)}</b> — {q.message}</p>
      </section>
    );
  }

  if (topic.status !== "Open") return null;

  // Sends the helper's quote (price and message) to the backend.
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await studyApi.submitQuote(topic._id, { price: Number(price), message });
      await onQuoted?.(res.message);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className={`${stCard} space-y-3 p-5`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold">Send a quote</h2>
        {topic.minTrust > 0 && <span className="text-xs text-kd-mute">Requires {topic.minTrust}+ trust</span>}
      </div>
      <ErrorBox error={error} />
      <div className="grid gap-3 sm:grid-cols-[160px_minmax(0,1fr)]">
        <label className="block text-sm font-medium">
          Price (BDT)
          <input type="number" min="1" step="1" required value={price} onChange={(e) => setPrice(e.target.value)} className={`${stInput} mt-1`} />
        </label>
        <label className="block text-sm font-medium">
          Proposal message
          <input type="text" maxLength={500} required value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Explain how you can help and your timeline" className={`${stInput} mt-1`} />
        </label>
      </div>
      <button type="submit" disabled={busy} className={stBtnPrimary}>{busy ? "Sending…" : "Send quote"}</button>
    </form>
  );
}
