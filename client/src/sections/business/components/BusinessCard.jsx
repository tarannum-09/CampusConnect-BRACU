// Module 2: one business in the search results.
import { ui } from "../constants";
import StarRating from "./StarRating";

export default function BusinessCard({ business, onOpen }) {
  return (
    <button type="button" onClick={() => onOpen(business._id)} className={`${ui.card} text-left hover:border-purple-300`}>
      <div className="flex items-center gap-3">
        {business.logo
          ? <img src={business.logo} alt="" className="h-14 w-14 rounded-xl object-cover" />
          : <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-purple-100 text-xl font-bold text-purple-800">{business.businessName[0]}</div>}
        <div className="min-w-0">
          <h3 className="truncate font-bold">{business.businessName}</h3>
          <p className={ui.muted}>{business.category}</p>
          <StarRating value={business.averageRating} count={business.ratingCount} />
        </div>
      </div>
      <p className="mt-2 line-clamp-2 text-sm text-stone-600">{business.description}</p>
    </button>
  );
}
