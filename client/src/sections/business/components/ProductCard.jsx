// Module 2: one item shown as a "pin" - big photo, name, shop and price; "Add to cart" appears on the photo.
import { money } from "../utils";
import Picture from "./Picture";
import StarRating from "./StarRating";

export default function ProductCard({ product, onAdd, onOpenBusiness }) {
  const shop = product.business && typeof product.business === "object" ? product.business : null;
  return (
    <article className="group mb-5 break-inside-avoid">
      <div className="relative overflow-hidden rounded-3xl bg-[#efe6dc]">
        <Picture src={product.productImage} alt={product.productName} className="block h-auto w-full transition duration-300 group-hover:scale-[1.03]" />
        {onAdd && (
          <button
            type="button"
            onClick={() => onAdd(product)}
            className="absolute bottom-3 right-3 rounded-full bg-white/95 px-4 py-2 text-sm font-medium text-stone-900 shadow-sm transition hover:bg-[#b5482f] hover:text-white sm:opacity-0 sm:group-hover:opacity-100"
          >
            + Add to cart
          </button>
        )}
        <span className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1 text-sm font-semibold text-stone-900">{money(product.price)}</span>
      </div>
      <div className="px-1 pt-2">
        <h3 className="text-[15px] font-medium leading-snug text-stone-900">{product.productName}</h3>
        {shop && onOpenBusiness && (
          <button type="button" className="mt-0.5 flex items-center gap-2 text-left text-sm text-stone-500 hover:text-stone-900" onClick={() => onOpenBusiness(shop._id)}>
            <Picture src={shop.logo} alt={shop.businessName} className="h-5 w-5 rounded-full object-cover" fallbackClass="h-5 w-5 rounded-full text-xs" />
            {shop.businessName}
          </button>
        )}
        {shop && onOpenBusiness && <StarRating value={shop.averageRating} count={shop.ratingCount} />}
        {!onOpenBusiness && product.description && <p className="mt-0.5 text-sm text-stone-500">{product.description}</p>}
        <p className="mt-0.5 text-xs text-stone-400">{product.stockQuantity} left</p>
      </div>
    </article>
  );
}
