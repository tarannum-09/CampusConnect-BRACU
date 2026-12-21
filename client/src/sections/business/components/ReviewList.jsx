// Module 2: buyer reviews for a shop, shown as soft quote cards.
import { ui } from "../constants";
import { dateText } from "../utils";
import StarRating from "./StarRating";

export default function ReviewList({ reviews }) {
  if (reviews.length === 0) return <p className={ui.muted}>No reviews yet.</p>;
  return (
    <div className="columns-1 gap-4 md:columns-2 lg:columns-3">
      {reviews.map((review) => (
        <article key={review._id} className="mb-4 break-inside-avoid rounded-3xl bg-white p-5 shadow-[0_1px_2px_rgba(60,40,20,0.04)]">
          <StarRating value={review.rating} />
          {review.comment && <p className="mt-2 font-serif text-[17px] leading-snug text-stone-800">“{review.comment}”</p>}
          <p className="mt-3 text-xs text-stone-400">{review.buyer?.name || "Buyer"} · {dateText(review.createdAt)}</p>
        </article>
      ))}
    </div>
  );
}
