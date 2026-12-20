// Module 1: form to create or edit a business profile (name, category, description, contact, hours, logo).
import { useState } from "react";
import { bzApi } from "../api";
import { ui } from "../constants";
import ImageInput from "./ImageInput";

const EMPTY = { businessName: "", category: "", description: "", operatingHours: "", logo: "", contact: { phone: "", email: "", address: "", website: "" } };

export default function BusinessForm({ business, categories, onSaved, onCancel, showError }) {
  const [form, setForm] = useState(business ? { ...EMPTY, ...business, contact: { ...EMPTY.contact, ...business.contact } } : EMPTY);
  const [saving, setSaving] = useState(false);

  // Change one top-level field.
  function setField(name, value) {
    setForm({ ...form, [name]: value });
  }

  // Change one contact field.
  function setContact(name, value) {
    setForm({ ...form, contact: { ...form.contact, [name]: value } });
  }

  // Save the profile; the server sends it to the admin for approval.
  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    try {
      const body = { businessName: form.businessName, category: form.category, description: form.description, operatingHours: form.operatingHours, logo: form.logo, contact: form.contact };
      const result = business ? await bzApi.updateBusiness(business._id, body) : await bzApi.createBusiness(body);
      onSaved(result.message);
    } catch (error) {
      showError(error.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className={`${ui.card} grid gap-3 sm:grid-cols-2`}>
      <h2 className="font-serif text-xl text-stone-900 sm:col-span-2">{business ? "Edit business" : "New business profile"}</h2>
      <label className={ui.label}>Business name *
        <input className={ui.input} value={form.businessName} onChange={(e) => setField("businessName", e.target.value)} maxLength={120} required />
      </label>
      <label className={ui.label}>Category *
        <select className={ui.input} value={form.category} onChange={(e) => setField("category", e.target.value)} required>
          <option value="">Choose a category</option>
          {categories.map((category) => <option key={category}>{category}</option>)}
        </select>
      </label>
      <label className={`${ui.label} sm:col-span-2`}>Description
        <textarea className={ui.input} rows={3} value={form.description} onChange={(e) => setField("description", e.target.value)} maxLength={2000} />
      </label>
      <label className={ui.label}>Phone
        <input className={ui.input} value={form.contact.phone} onChange={(e) => setContact("phone", e.target.value)} maxLength={30} />
      </label>
      <label className={ui.label}>Email
        <input className={ui.input} type="email" value={form.contact.email} onChange={(e) => setContact("email", e.target.value)} />
      </label>
      <label className={ui.label}>Address / pickup point
        <input className={ui.input} value={form.contact.address} onChange={(e) => setContact("address", e.target.value)} maxLength={300} />
      </label>
      <label className={ui.label}>Website or Facebook page
        <input className={ui.input} value={form.contact.website} onChange={(e) => setContact("website", e.target.value)} maxLength={300} />
      </label>
      <label className={`${ui.label} sm:col-span-2`}>Operating hours
        <input className={ui.input} value={form.operatingHours} onChange={(e) => setField("operatingHours", e.target.value)} placeholder="Sun-Thu, 10 AM - 6 PM" maxLength={160} />
      </label>
      <div className="sm:col-span-2">
        <ImageInput label="Logo" max={1} images={form.logo ? [form.logo] : []} onChange={(list) => setField("logo", list[0] || "")} />
      </div>
      <p className={`${ui.muted} sm:col-span-2`}>Phone or email is required. Saving sends the profile to the admin for approval.</p>
      <div className="flex gap-2 sm:col-span-2">
        <button className={ui.primary} disabled={saving}>{saving ? "Saving..." : "Save and submit"}</button>
        <button type="button" className={ui.button} onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}
