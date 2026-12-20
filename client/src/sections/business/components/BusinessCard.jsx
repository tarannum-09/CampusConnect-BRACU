// Module 2: one shop in the search results - cover photo, round logo, name, rating and a short line.
import Picture from "./Picture";
import StarRating from "./StarRating";

export default function BusinessCard({ business, onOpen }) {
  return (
    <button type="button" onClick={() => onOpen(business._id)} className="group mb-5 block w-full break-inside-avoid text-left">
      <div className="overflow-hidden rounded-3xl bg-[#efe6dc]">
        <Picture src={business.logo} alt={business.businessName} className="block aspect-[4/3] w-full object-cover transition duration-300 group-hover:scale-[1.03]" fallbackClass="aspect-[4/3]" />
      </div>
      <div className="px-1 pt-2">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="font-serif text-lg text-stone-900">{business.businessName}</h3>
          <span className="shrink-0 text-xs text-stone-400">{business.category}</span>
        </div>
        <StarRating value={business.averageRating} count={business.ratingCount} />
        <p className="mt-1 line-clamp-2 text-sm text-stone-500">{business.description}</p>
      </div>
    </button>
  );
}
