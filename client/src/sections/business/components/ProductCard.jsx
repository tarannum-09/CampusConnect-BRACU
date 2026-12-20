// Module 2: one product in search results or on a business page, with "Add to cart".
import { ui } from "../constants";
import { money } from "../utils";
import StarRating from "./StarRating";

export default function ProductCard({ product, businessName, onAdd, onOpenBusiness }) {
  return (
    <article className={`${ui.card} flex flex-col`}>
      {product.productImage
        ? <img src={product.productImage} alt={product.productName} className="h-40 w-full rounded-xl bg-stone-100 object-cover" />
        : <div className="flex h-40 items-center justify-center rounded-xl bg-purple-50 text-purple-300">No image</div>}
      {product.images?.length > 1 && (
        <div className="mt-2 flex gap-1">
          {product.images.slice(1).map((image, index) => <img key={index} src={image} alt="" className="h-10 w-10 rounded object-cover" />)}
        </div>
      )}
      <h3 className="mt-2 font-semibold">{product.productName}</h3>
      {onOpenBusiness && product.business && (
        <button type="button" className="text-left text-sm text-purple-700 underline" onClick={() => onOpenBusiness(product.business._id)}>
          {product.business.businessName}
        </button>
      )}
      {onOpenBusiness && product.business && <StarRating value={product.business.averageRating} count={product.business.ratingCount} />}
      {!onOpenBusiness && businessName && <p className={ui.muted}>{businessName}</p>}
      <p className="mt-1 line-clamp-3 flex-1 text-sm text-stone-600">{product.description}</p>
      <div className="mt-3 flex items-center justify-between">
        <strong>{money(product.price)}</strong>
        <span className={ui.muted}>{product.stockQuantity} left</span>
      </div>
      {onAdd && <button type="button" className={`${ui.primary} mt-3`} onClick={() => onAdd(product)}>Add to cart</button>}
    </article>
  );
}
