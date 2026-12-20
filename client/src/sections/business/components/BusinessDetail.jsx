// Module 2: one business page - profile, available items (add to cart), reviews and "Ask a question".
import { useEffect, useState } from "react";
import { bzApi } from "../api";
import { ui } from "../constants";
import InquiryForm from "./InquiryForm";
import ProductCard from "./ProductCard";
import ReviewList from "./ReviewList";
import StarRating from "./StarRating";

export default function BusinessDetail({ businessId, onBack, onAddToCart, showError, showNotice }) {
  const [business, setBusiness] = useState(null);
  const [isOwner, setIsOwner] = useState(false);
  const [products, setProducts] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [asking, setAsking] = useState(false);

  // Load the business, its items and its reviews together.
  async function load() {
    try {
      const [info, items, reviewData] = await Promise.all([
        bzApi.business(businessId),
        bzApi.businessProducts(businessId),
        bzApi.reviews(businessId),
      ]);
      setBusiness(info.business);
      setIsOwner(info.isOwner);
      setProducts(items.products.filter((product) => product.isAvailable && product.stockQuantity > 0));
      setReviews(reviewData.reviews);
    } catch (error) {
      showError(error.message);
    }
  }

  useEffect(() => {
    load();
  }, [businessId]);

  if (!business) return <p className={ui.muted}>Loading...</p>;
  const contact = business.contact || {};

  return (
    <div>
      <button type="button" className={`${ui.button} mb-4`} onClick={onBack}>← Back to results</button>
      <section className={`${ui.card} mb-4 flex flex-wrap gap-4`}>
        {business.logo && <img src={business.logo} alt="" className="h-24 w-24 rounded-2xl object-cover" />}
        <div className="min-w-0 flex-1">
          <h2 className="text-xl font-bold">{business.businessName}</h2>
          <p className={ui.muted}>{business.category}</p>
          <StarRating value={business.averageRating} count={business.ratingCount} />
          <p className="mt-2 text-sm">{business.description}</p>
          <p className={`${ui.muted} mt-2`}>
            {contact.phone && `📞 ${contact.phone}  `}{contact.email && `✉ ${contact.email}  `}{contact.address && `📍 ${contact.address}  `}
            {business.operatingHours && `🕒 ${business.operatingHours}`}
          </p>
          {contact.website && <a className="text-sm text-purple-700 underline" href={contact.website} target="_blank" rel="noreferrer">{contact.website}</a>}
        </div>
        {!isOwner && (
          <button type="button" className={`${ui.button} self-start`} onClick={() => setAsking(!asking)}>
            {asking ? "Close question" : "Ask a question"}
          </button>
        )}
      </section>

      {asking && (
        <InquiryForm business={business} products={products} onSent={(message) => { setAsking(false); showNotice(message); }} showError={showError} />
      )}

      <h3 className="mb-3 text-lg font-bold">Items ({products.length})</h3>
      {products.length === 0 && <p className={ui.muted}>No items available right now.</p>}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {products.map((product) => (
          <ProductCard key={product._id} product={product} onAdd={isOwner ? null : (item) => onAddToCart(item, business)} />
        ))}
      </div>

      <h3 className="mb-3 text-lg font-bold">Reviews ({reviews.length})</h3>
      <ReviewList reviews={reviews} />
    </div>
  );
}
