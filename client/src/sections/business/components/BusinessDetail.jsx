// Module 2: one shop page - profile, available items (add to cart), reviews and "Ask a question".
import { useEffect, useState } from "react";
import { bzApi } from "../api";
import { ui } from "../constants";
import InquiryForm from "./InquiryForm";
import Picture from "./Picture";
import ProductCard from "./ProductCard";
import ReviewList from "./ReviewList";
import StarRating from "./StarRating";

export default function BusinessDetail({ businessId, onBack, onAddToCart, showError, showNotice }) {
  const [business, setBusiness] = useState(null);
  const [isOwner, setIsOwner] = useState(false);
  const [products, setProducts] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [asking, setAsking] = useState(false);

  // Load the shop, its items and its reviews together.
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
  const details = [
    ["Hours", business.operatingHours], ["Where", contact.address], ["Phone", contact.phone], ["Email", contact.email],
  ].filter(([, value]) => value);

  return (
    <div>
      <button type="button" className="mb-5 text-sm text-stone-500 hover:text-stone-900" onClick={onBack}>← Back to discover</button>

      <section className="mb-8 flex flex-col items-center text-center">
        <Picture src={business.logo} alt={business.businessName} className="h-28 w-28 rounded-full object-cover shadow-md" fallbackClass="h-28 w-28 rounded-full" />
        <h2 className={`${ui.heading} mt-4 text-3xl`}>{business.businessName}</h2>
        <p className="mt-1 text-sm text-stone-500">{business.category} · <StarRating value={business.averageRating} count={business.ratingCount} /></p>
        <p className="mt-3 max-w-xl text-stone-600">{business.description}</p>
        <dl className="mt-4 flex flex-wrap justify-center gap-x-6 gap-y-1 text-sm">
          {details.map(([label, value]) => (
            <div key={label}><dt className="inline text-stone-400">{label} </dt><dd className="inline text-stone-700">{value}</dd></div>
          ))}
        </dl>
        {contact.website && <a className="mt-2 text-sm text-[#b5482f] underline" href={contact.website} target="_blank" rel="noreferrer">{contact.website}</a>}
        {!isOwner && (
          <button type="button" className={`${ui.button} mt-4`} onClick={() => setAsking(!asking)}>
            {asking ? "Close" : "Message the shop"}
          </button>
        )}
      </section>

      {asking && (
        <div className="mx-auto mb-8 max-w-xl">
          <InquiryForm business={business} products={products} onSent={(message) => { setAsking(false); showNotice(message); }} showError={showError} />
        </div>
      )}

      <h3 className={`${ui.heading} mb-4 text-xl`}>Items <span className="text-base text-stone-400">({products.length})</span></h3>
      {products.length === 0 && <p className={ui.muted}>No items available right now.</p>}
      <div className="mb-10 columns-2 gap-5 md:columns-3 lg:columns-4">
        {products.map((product) => (
          <ProductCard key={product._id} product={product} onAdd={isOwner ? null : (item) => onAddToCart(item, business)} />
        ))}
      </div>

      <h3 className={`${ui.heading} mb-4 text-xl`}>Reviews <span className="text-base text-stone-400">({reviews.length})</span></h3>
      <ReviewList reviews={reviews} />
    </div>
  );
}
