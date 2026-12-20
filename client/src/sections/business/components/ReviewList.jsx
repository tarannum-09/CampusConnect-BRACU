// Module 2: list of buyer reviews for a business.
import { ui } from "../constants";
import { dateText } from "../utils";
import StarRating from "./StarRating";

export default function ReviewList({ reviews }) {
  if (reviews.length === 0) return <p className={ui.muted}>No reviews yet.</p>;
  return (
    <div className="grid gap-3">
      {reviews.map((review) => (
        <article key={review._id} className={ui.card}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <strong className="text-sm">{review.buyer?.name || "Buyer"}</strong>
            <span className={ui.muted}>{dateText(review.createdAt)}</span>
          </div>
          <StarRating value={review.rating} />
          {review.comment && <p className="mt-1 text-sm">{review.comment}</p>}
        </article>
      ))}
    </div>
  );
}
