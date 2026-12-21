// This component handles mutual 1-5 star ratings between seeker and helper after resolution.
import { useState } from "react";
import { studyApi } from "../api";
import { RATING_TAGS, stBtnPrimary, stCard, stChip, stInput } from "../utils";
import { ErrorBox, Notice } from "./shared";

// Displays revealed mutual ratings and lets either party submit their single rating.
export default function RatingPanel({ topicId, ratingsInfo, onRated }) {
  const [stars, setStars] = useState(5);
  const [selectedTags, setSelectedTags] = useState([]);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [doneMessage, setDoneMessage] = useState("");

  // Toggles one feedback tag in the rating form.
  function toggleTag(tag) {
    setSelectedTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));
  }

  // Submits one rating for the resolved topic exchange.
  async function submitRating(event) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await studyApi.rateExchange(topicId, { rating: stars, tags: selectedTags, comment });
      setDoneMessage(res.message);
      await onRated();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={`${stCard} p-5 sm:p-6`}>
      <h2 className="text-lg font-semibold">Mutual exchange rating</h2>
      {ratingsInfo?.visible ? (
        <div className="mt-3 space-y-2">
          {ratingsInfo.ratings.map((item) => (
            <div key={item._id} className="rounded-xl bg-neutral-50 p-3 text-sm">
              <p className="font-semibold">{item.rater?.name} rated {item.ratee?.name}: {item.rating}/5 ★</p>
              {item.comment && <p className="mt-1 text-kd-mute">{item.comment}</p>}
            </div>
          ))}
        </div>
      ) : (
        <p className="mt-1 text-sm text-kd-mute">{ratingsInfo?.message || "Both sides rate once after completion."}</p>
      )}

      {doneMessage && <Notice className="mt-3">{doneMessage}</Notice>}
      {!doneMessage && ratingsInfo?.hasRated && (
        <Notice className="mt-3">You have already submitted your rating for this request.</Notice>
      )}
      {!doneMessage && ratingsInfo?.canRate && (
        <form onSubmit={submitRating} className="mt-4 space-y-3 border-t border-kd-line pt-4">
          <div className="flex items-center gap-2 text-sm">
            <span>Rating:</span>
            {[1, 2, 3, 4, 5].map((value) => (
              <button key={value} type="button" onClick={() => setStars(value)} className={`rounded-lg px-2.5 py-1 font-semibold ${stars >= value ? "bg-amber-100 text-amber-800" : "bg-neutral-100 text-kd-mute"}`}>
                {value}★
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {RATING_TAGS.map((tag) => (
              <button key={tag} type="button" onClick={() => toggleTag(tag)} className={`${stChip} border ${selectedTags.includes(tag) ? "border-indigo-600 bg-indigo-50 text-indigo-700" : "border-kd-line bg-white text-kd-mute"}`}>
                {tag}
              </button>
            ))}
          </div>
          <input value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Short comment (optional)" className={stInput} />
          <ErrorBox error={error} />
          <button disabled={busy} className={stBtnPrimary}>{busy ? "Submitting…" : "Submit rating"}</button>
        </form>
      )}
    </section>
  );
}
