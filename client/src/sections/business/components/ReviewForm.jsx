// Module 2, feature 3: after a Completed order the buyer gives 1-5 stars and a short review.
import { useState } from "react";
import { bzApi } from "../api";
import { ui } from "../constants";
import StarRating from "./StarRating";

export default function ReviewForm({ order, onDone, onCancel, showError }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [sending, setSending] = useState(false);

  // Send the review; the server updates the business's average rating.
  async function submit(event) {
    event.preventDefault();
    setSending(true);
    try {
      const result = await bzApi.sendReview({ orderId: order._id, rating, comment });
      onDone(`${result.message}. New average: ${result.averageRating} ★`);
    } catch (error) {
      showError(error.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-3 grid gap-2 rounded-xl bg-amber-50 p-3">
      <span className={ui.label}>Rate {order.business?.businessName}</span>
      <StarRating value={rating} onChange={setRating} />
      <textarea className={ui.input} rows={2} value={comment} onChange={(e) => setComment(e.target.value)} maxLength={1000} placeholder="Short review (optional)" />
      <div className="flex gap-2">
        <button className={ui.primary} disabled={sending}>{sending ? "Sending..." : "Submit review"}</button>
        <button type="button" className={ui.button} onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}
