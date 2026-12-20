// Module 1: the owner's businesses with their approval status; create, edit and open products.
import { useEffect, useState } from "react";
import { bzApi } from "../api";
import { ui } from "../constants";
import BusinessForm from "./BusinessForm";
import OwnerProducts from "./OwnerProducts";
import Picture from "./Picture";
import StarRating from "./StarRating";
import StatusBadge from "./StatusBadge";

export default function MyBusinessPanel({ categories, showError, showNotice }) {
  const [businesses, setBusinesses] = useState([]);
  const [editing, setEditing] = useState(null); // null = list, "new" = new form, object = edit form
  const [productsOf, setProductsOf] = useState(null); // business whose products are open

  // Load my businesses from the server.
  async function load() {
    try {
      const result = await bzApi.myBusinesses();
      setBusinesses(result.businesses);
    } catch (error) {
      showError(error.message);
    }
  }

  useEffect(() => {
    load();
  }, []);

  // Close the form, show the server message and reload.
  function saved(message) {
    setEditing(null);
    showNotice(message);
    load();
  }

  if (editing) {
    return <BusinessForm business={editing === "new" ? null : editing} categories={categories} onSaved={saved} onCancel={() => setEditing(null)} showError={showError} />;
  }
  if (productsOf) {
    return <OwnerProducts business={productsOf} categories={categories} onBack={() => setProductsOf(null)} showError={showError} showNotice={showNotice} />;
  }

  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="font-serif text-xl text-stone-900">My businesses</h2>
        <button type="button" className={ui.primary} onClick={() => setEditing("new")}>+ New business</button>
      </div>
      {businesses.length === 0 && <p className={ui.muted}>You have no business yet. Create one; an admin approves it before it is public.</p>}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {businesses.map((business) => (
          <article key={business._id} className="overflow-hidden rounded-3xl bg-white shadow-[0_1px_2px_rgba(60,40,20,0.04),0_8px_24px_rgba(60,40,20,0.06)]">
            <Picture src={business.logo} alt={business.businessName} className="block aspect-[16/9] w-full object-cover" fallbackClass="aspect-[16/9]" />
            <div className="p-5">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-serif text-xl text-stone-900">{business.businessName}</h3>
                <StatusBadge status={business.status} />
              </div>
              <p className={ui.muted}>{business.category}</p>
              {business.status === "approved" && <StarRating value={business.averageRating} count={business.ratingCount} />}
              {business.status === "rejected" && <p className="mt-2 rounded-xl bg-red-50 p-2 text-sm text-red-800">Rejected: {business.rejectionReason}. Edit and save to send it again.</p>}
              {business.status === "pending" && <p className="mt-2 text-sm text-amber-800">Waiting for admin approval.</p>}
              <div className="mt-4 flex flex-wrap gap-2">
                <button type="button" className={ui.button} onClick={() => setEditing(business)}>Edit profile</button>
                <button type="button" className={ui.primary} disabled={business.status !== "approved"} onClick={() => setProductsOf(business)}>Manage products</button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
