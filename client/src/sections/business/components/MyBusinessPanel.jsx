// Module 1: the owner's businesses with their approval status; create, edit and open products.
import { useEffect, useState } from "react";
import { bzApi } from "../api";
import { ui } from "../constants";
import BusinessForm from "./BusinessForm";
import OwnerProducts from "./OwnerProducts";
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
        <h2 className="text-lg font-bold">My businesses</h2>
        <button type="button" className={ui.primary} onClick={() => setEditing("new")}>+ New business</button>
      </div>
      {businesses.length === 0 && <p className={ui.muted}>You have no business yet. Create one; an admin approves it before it is public.</p>}
      <div className="grid gap-4 md:grid-cols-2">
        {businesses.map((business) => (
          <article key={business._id} className={ui.card}>
            <div className="flex items-start gap-3">
              {business.logo && <img src={business.logo} alt="" className="h-14 w-14 rounded-xl object-cover" />}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-bold">{business.businessName}</h3>
                  <StatusBadge status={business.status} />
                </div>
                <p className={ui.muted}>{business.category}</p>
                {business.status === "approved" && <StarRating value={business.averageRating} count={business.ratingCount} />}
              </div>
            </div>
            {business.status === "rejected" && <p className="mt-2 rounded-lg bg-red-50 p-2 text-sm text-red-800">Rejected: {business.rejectionReason}. Edit and save to send it again.</p>}
            {business.status === "pending" && <p className="mt-2 text-sm text-amber-800">Waiting for admin approval.</p>}
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className={ui.button} onClick={() => setEditing(business)}>Edit profile</button>
              <button type="button" className={ui.primary} disabled={business.status !== "approved"} onClick={() => setProductsOf(business)}>Manage products</button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
