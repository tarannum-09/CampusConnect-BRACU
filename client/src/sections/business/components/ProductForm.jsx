// Module 1: form to add or edit a product or service (name, price, stock, images, description).
import { useState } from "react";
import { bzApi } from "../api";
import { ui } from "../constants";
import ImageInput from "./ImageInput";

const EMPTY = { productName: "", category: "", description: "", price: "", stockQuantity: "1", isAvailable: true, images: [] };

export default function ProductForm({ businessId, product, categories, onSaved, onCancel, showError }) {
  const start = product ? { ...product, images: product.images?.length ? product.images : (product.productImage ? [product.productImage] : []) } : EMPTY;
  const [form, setForm] = useState(start);
  const [saving, setSaving] = useState(false);

  // Change one field of the form.
  function setField(name, value) {
    setForm({ ...form, [name]: value });
  }

  // Save the product (add or update).
  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    try {
      const body = {
        productName: form.productName,
        category: form.category,
        description: form.description,
        price: Number(form.price),
        stockQuantity: Number(form.stockQuantity),
        isAvailable: form.isAvailable,
        images: form.images,
      };
      const result = product ? await bzApi.updateProduct(product._id, body) : await bzApi.addProduct(businessId, body);
      onSaved(result.message);
    } catch (error) {
      showError(error.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className={`${ui.card} mb-4 grid gap-3 sm:grid-cols-2`}>
      <h3 className="font-bold sm:col-span-2">{product ? "Edit item" : "Add a product or service"}</h3>
      <label className={ui.label}>Name *
        <input className={ui.input} value={form.productName} onChange={(e) => setField("productName", e.target.value)} maxLength={150} required />
      </label>
      <label className={ui.label}>Category
        <select className={ui.input} value={form.category} onChange={(e) => setField("category", e.target.value)}>
          <option value="">Same as business</option>
          {categories.map((category) => <option key={category}>{category}</option>)}
        </select>
      </label>
      <label className={ui.label}>Price (৳) *
        <input className={ui.input} type="number" min="0" step="0.01" value={form.price} onChange={(e) => setField("price", e.target.value)} required />
      </label>
      <label className={ui.label}>Stock (how many you can sell) *
        <input className={ui.input} type="number" min="0" step="1" value={form.stockQuantity} onChange={(e) => setField("stockQuantity", e.target.value)} required />
      </label>
      <label className={`${ui.label} sm:col-span-2`}>Description
        <textarea className={ui.input} rows={2} value={form.description} onChange={(e) => setField("description", e.target.value)} maxLength={2000} />
      </label>
      <label className="flex items-center gap-2 text-sm font-medium sm:col-span-2">
        <input type="checkbox" checked={form.isAvailable} onChange={(e) => setField("isAvailable", e.target.checked)} />
        Available (an item with 0 stock is always Unavailable)
      </label>
      <div className="sm:col-span-2">
        <ImageInput label="Images" max={4} images={form.images} onChange={(list) => setField("images", list)} />
      </div>
      <div className="flex gap-2 sm:col-span-2">
        <button className={ui.primary} disabled={saving}>{saving ? "Saving..." : "Save item"}</button>
        <button type="button" className={ui.button} onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}
