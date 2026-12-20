// Module 1: the owner's product list for one business - add, edit, delete, Available/Unavailable.
import { useEffect, useState } from "react";
import { bzApi } from "../api";
import { ui } from "../constants";
import { money } from "../utils";
import Picture from "./Picture";
import ProductForm from "./ProductForm";

export default function OwnerProducts({ business, categories, onBack, showError, showNotice }) {
  const [products, setProducts] = useState([]);
  const [editing, setEditing] = useState(null); // null = no form, "new" = add form, object = edit form

  // Load all products of this business (the owner also sees unavailable ones).
  async function load() {
    try {
      const result = await bzApi.businessProducts(business._id);
      setProducts(result.products);
    } catch (error) {
      showError(error.message);
    }
  }

  useEffect(() => {
    load();
  }, [business._id]);

  // Run one product action, show its message and reload the list.
  async function run(action) {
    try {
      const result = await action();
      showNotice(result.message);
      load();
    } catch (error) {
      showError(error.message);
    }
  }

  // Ask before deleting a product.
  function remove(product) {
    if (window.confirm(`Delete "${product.productName}"?`)) run(() => bzApi.deleteProduct(product._id));
  }

  // Close the form after saving.
  function saved(message) {
    setEditing(null);
    showNotice(message);
    load();
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <button type="button" className={ui.button} onClick={onBack}>← My businesses</button>
        <h2 className="font-serif text-xl text-stone-900">{business.businessName}: products</h2>
        <button type="button" className={ui.primary} onClick={() => setEditing("new")}>+ Add item</button>
      </div>
      {editing && (
        <ProductForm businessId={business._id} product={editing === "new" ? null : editing} categories={categories} onSaved={saved} onCancel={() => setEditing(null)} showError={showError} />
      )}
      {products.length === 0 && <p className={ui.muted}>No items yet.</p>}
      <div className="grid gap-3">
        {products.map((product) => (
          <article key={product._id} className={`${ui.card} flex flex-wrap items-center gap-3`}>
            <Picture src={product.productImage} alt={product.productName} className="h-20 w-20 rounded-2xl object-cover" fallbackClass="h-20 w-20 rounded-2xl" />
            <div className="min-w-0 flex-1">
              <h3 className="font-semibold">{product.productName}</h3>
              <p className={ui.muted}>{money(product.price)} · Stock {product.stockQuantity} · {product.images?.length || 0} image(s)</p>
              <span className={`text-xs font-semibold ${product.isAvailable ? "text-green-700" : "text-red-700"}`}>
                {product.isAvailable ? "Available" : "Unavailable"}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={ui.button} onClick={() => run(() => bzApi.setAvailability(product._id, !product.isAvailable))}>
                Mark {product.isAvailable ? "Unavailable" : "Available"}
              </button>
              <button type="button" className={ui.button} onClick={() => setEditing(product)}>Edit</button>
              <button type="button" className={ui.danger} onClick={() => remove(product)}>Delete</button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
