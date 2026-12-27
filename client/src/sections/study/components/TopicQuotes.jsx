// This component shows the Paid topic poster a comparison table of helper quotes and lets them accept one.
import { useEffect, useState } from "react";
import { studyApi } from "../api";
import { stBtnPrimary, stBtnSm, stCard, stChip, taka, timeAgo } from "../utils";
import { Avatar, ErrorBox, TrustPill } from "./shared";
import ProfileTrigger from "./ProfileTrigger";

const QUOTE_CHIP = {
  Pending: "bg-amber-50 text-amber-800",
  Accepted: "bg-emerald-50 text-emerald-700",
  Closed: "bg-gray-100 text-gray-600",
};

// Renders a quote comparison and single-winner accept table for a Paid topic.
export default function TopicQuotes({ topicId, topicStatus, onAccepted }) {
  const [quotes, setQuotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState(null);

  // Loads helper quotes sorted by trust score for this Paid topic.
  async function loadQuotes() {
    try {
      const res = await studyApi.quotes(topicId);
      setQuotes(res.quotes || []);
      setError(null);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadQuotes();
  }, [topicId, topicStatus]);

  // Atomically accepts one quote and assigns the topic to that helper.
  async function accept(quoteId) {
    setBusyId(quoteId);
    setError(null);
    try {
      const res = await studyApi.acceptQuote(topicId, quoteId);
      await loadQuotes();
      await onAccepted?.(res.message);
    } catch (err) {
      setError(err);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className={`${stCard} p-5 sm:p-6`}>
      <div className="border-b border-kd-line pb-3">
        <h2 className="text-lg font-semibold">Quotes ({quotes.length})</h2>
        <p className="text-xs text-kd-mute">Compare prices, trust ratings, and past stats. Accepting one closes all others and marks the topic Assigned.</p>
      </div>

      <ErrorBox error={error} className="mt-3" />
      {loading && <p className="py-4 text-sm text-kd-mute">Loading quotes…</p>}
      {!loading && quotes.length === 0 && <p className="py-4 text-sm text-kd-mute">No quotes submitted yet.</p>}

      {quotes.length > 0 && (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[620px] text-left text-sm">
            <thead className="border-b border-kd-line text-xs uppercase text-kd-mute">
              <tr>
                <th className="py-2 pr-3">Helper</th>
                <th className="py-2 pr-3">Trust &amp; Stats</th>
                <th className="py-2 pr-3">Price</th>
                <th className="py-2 pr-3">Message</th>
                <th className="py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-kd-line">
              {quotes.map((q) => (
                <tr key={q.quoteId} className="align-top">
                  <td className="py-3 pr-3">
                    <ProfileTrigger user={q.helper} topicId={topicId}>
                      <Avatar name={q.helper.name} size="sm" />
                      <div>
                        <p className="font-semibold">{q.helper.name}</p>
                        <p className="text-xs text-kd-mute">{q.helper.department} · {timeAgo(q.createdAt)}</p>
                      </div>
                    </ProfileTrigger>
                  </td>
                  <td className="py-3 pr-3">
                    <TrustPill score={q.helper.trustScore} label={q.helper.trustLabel} />
                    <p className="mt-1 text-xs text-kd-mute">
                      {q.helper.stats.acceptedAnswers} best · {q.helper.stats.completedRequests} done · {q.helper.stats.avgRating}★
                    </p>
                  </td>
                  <td className="py-3 pr-3 font-semibold tabular-nums">{taka(q.price)}</td>
                  <td className="py-3 pr-3 text-gray-700">{q.message}</td>
                  <td className="py-3 text-right">
                    {topicStatus === "Open" && q.status === "Pending" ? (
                      <button type="button" onClick={() => accept(q.quoteId)} disabled={busyId === q.quoteId} className={`${stBtnPrimary} ${stBtnSm}`}>
                        {busyId === q.quoteId ? "Accepting…" : "Accept quote"}
                      </button>
                    ) : (
                      <span className={`${stChip} ${QUOTE_CHIP[q.status] || QUOTE_CHIP.Closed}`}>{q.status}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
