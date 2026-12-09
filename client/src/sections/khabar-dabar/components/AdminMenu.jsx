// This screen lets a Khabar Dabar admin manage menu items and availability.
import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "../api";
import { FoodImage, Message, tk, useMenu } from "./shared";

const EMPTY = { name: "", description: "", price: "", category: "", image: "", available: true };

function Modal({ title, onClose, children }) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-20 grid place-items-end bg-black/40 sm:place-items-center" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={title} className="max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-white p-6 sm:max-w-lg sm:rounded-3xl">
        <h2 className="mb-4 text-xl font-semibold">{title}</h2>
        {children}
      </div>
    </div>
  );
}

const Field = ({ label, children }) => (
  <label className="block text-sm font-medium">{label}<div className="mt-1 font-normal">{children}</div></label>
);
const input = "min-h-11 w-full rounded-xl border border-kd-line px-4";

function FoodForm({ food, categories, onSaved, onClose }) {
  const [form, setForm] = useState(food ? { ...EMPTY, ...food, price: String(food.price) } : EMPTY);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    if (saving) return; // prevents double submit
    setSaving(true); setError("");
    try {
      const body = { name: form.name, description: form.description, price: form.price, category: form.category, image: form.image };
      if (food) await api.updateFood(food.id, body);
      else await api.addFood({ ...body, available: form.available });
      onSaved(food ? `${form.name} updated` : `${form.name} added to the menu`);
    } catch (err) { setError(err.message); setSaving(false); }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <Field label="Food name"><input className={input} value={form.name} onChange={set("name")} maxLength={80} required /></Field>
      <Field label="Short description"><textarea className={`${input} py-2`} rows={2} value={form.description} onChange={set("description")} maxLength={200} /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Price (Tk)"><input className={input} type="number" min="0" step="1" inputMode="decimal" value={form.price} onChange={set("price")} required /></Field>
        <Field label="Category">
          <select className={input} value={form.category} onChange={set("category")} required>
            <option value="" disabled>Select</option>{categories.map((c) => <option key={c}>{c}</option>)}
          </select>
        </Field>
      </div>
      <Field label="Image link (optional)"><input className={input} type="url" placeholder="https://…" value={form.image} onChange={set("image")} /></Field>
      {!food && (
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input type="checkbox" className="h-5 w-5 accent-kd-green-deep" checked={form.available} onChange={(e) => setForm({ ...form, available: e.target.checked })} />
          Available to order right away
        </label>
      )}
      {error && <Message>{error}</Message>}
      <div className="flex gap-3 pt-2">
        <button type="button" onClick={onClose} className="min-h-11 flex-1 rounded-full border border-kd-line font-semibold">Cancel</button>
        <button disabled={saving} className="min-h-11 flex-1 rounded-full bg-kd-green-deep font-semibold text-white disabled:opacity-60">
          {saving ? "Saving…" : food ? "Save changes" : "Add item"}
        </button>
      </div>
    </form>
  );
}

function AvailabilityToggle({ food, onToggle }) {
  return (
    <button role="switch" aria-checked={food.available} onClick={() => onToggle(food)}
      className="flex min-h-11 items-center gap-2 text-sm font-medium">
      <span className={`relative h-6 w-11 rounded-full transition-colors ${food.available ? "bg-kd-green-deep" : "bg-neutral-300"}`}>
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${food.available ? "left-[1.375rem]" : "left-0.5"}`} />
      </span>
      <span className={food.available ? "text-kd-green-deep" : "text-kd-red-deep"}>{food.available ? "Available" : "Out of stock"}</span>
    </button>
  );
}

export default function AdminMenu() {
  const { foods, categories, loading, error, reload } = useMenu();
  const [category, setCategory] = useState("");
  const [editing, setEditing] = useState(null);   // null | {} (new) | food
  const [deleting, setDeleting] = useState(null);
  const [notice, setNotice] = useState({ text: "", tone: "ok" });
  const timer = useRef();

  const say = (text, tone = "ok") => {
    setNotice({ text, tone }); clearTimeout(timer.current);
    timer.current = setTimeout(() => setNotice({ text: "" }), 4000);
  };

  const rows = useMemo(
    () => foods.filter((f) => !category || f.category === category),
    [foods, category]
  );
  const out = rows.filter((f) => !f.available).length;

  async function toggle(food) {
    try { await api.setAvailability(food.id, !food.available); say(`${food.name} is now ${food.available ? "out of stock" : "available"}`); reload(); }
    catch (e) { say(e.message, "error"); }
  }
  async function confirmDelete() {
    try { await api.deleteFood(deleting.id); say(`${deleting.name} removed from the menu`); setDeleting(null); reload(); }
    catch (e) { say(e.message, "error"); setDeleting(null); }
  }

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Menu management</h1>
          <p className="text-sm text-kd-mute">{rows.length} items shown · {rows.length - out} available · {out} out of stock</p>
        </div>
        <button onClick={() => setEditing({})} className="min-h-11 rounded-full bg-kd-green-deep px-6 font-semibold text-white hover:bg-[#066a35]">Add food item</button>
      </div>

      <div className="mb-4 flex gap-2">
        <label className="text-sm"><span className="sr-only">Category</span>
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="min-h-10 rounded-xl border border-kd-line px-3">
            <option value="">All categories</option>{categories.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
      </div>

      <div aria-live="polite" className="mb-3 min-h-0">{notice.text && <Message tone={notice.tone}>{notice.text}</Message>}</div>
      {error && <Message onRetry={reload}>{error}</Message>}
      {loading && <p className="py-10 text-center text-kd-mute">Loading menu…</p>}
      {!loading && !error && rows.length === 0 && <p className="rounded-2xl border border-dashed border-kd-line py-12 text-center text-kd-mute">No items here yet. Use “Add food item” to create one.</p>}

      {rows.length > 0 && (
        <>
          {/* Desktop/tablet: structured table */}
          <div className="hidden overflow-x-auto rounded-2xl border border-kd-line md:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-neutral-50 text-kd-mute"><tr>
                {["Item", "Category", "Price", "Availability", ""].map((h) => <th key={h} scope="col" className="px-4 py-3 font-medium">{h || <span className="sr-only">Actions</span>}</th>)}
              </tr></thead>
              <tbody>
                {rows.map((f) => (
                  <tr key={f.id} className="border-t border-kd-line">
                    <td className="px-4 py-3"><div className="flex items-center gap-3">
                      <FoodImage food={f} className="h-12 w-12 shrink-0 rounded-lg text-xl" />
                      <div className="min-w-0"><p className="font-medium">{f.name}</p><p className="max-w-64 truncate text-xs text-kd-mute">{f.description}</p></div>
                    </div></td>
                    <td className="px-4 py-3">{f.category}</td>
                    <td className="px-4 py-3 font-semibold text-kd-green-deep">{tk(f.price)}</td>
                    <td className="px-4 py-3"><AvailabilityToggle food={f} onToggle={toggle} /></td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button onClick={() => setEditing(f)} className="min-h-10 px-3 font-semibold text-kd-green-deep">Edit</button>
                      <button onClick={() => setDeleting(f)} className="min-h-10 px-3 font-semibold text-kd-red-deep">Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile: cards */}
          <ul className="space-y-3 md:hidden">
            {rows.map((f) => (
              <li key={f.id} className="rounded-2xl border border-kd-line p-3">
                <div className="flex gap-3">
                  <FoodImage food={f} className="h-16 w-16 shrink-0 rounded-xl" />
                  <div className="min-w-0 flex-1">
                    <div className="flex justify-between gap-2"><p className="font-medium">{f.name}</p><p className="font-semibold text-kd-green-deep">{tk(f.price)}</p></div>
                    <p className="text-xs text-kd-mute">{f.category}</p>
                  </div>
                </div>
                <div className="mt-2 flex items-center justify-between border-t border-kd-line pt-2">
                  <AvailabilityToggle food={f} onToggle={toggle} />
                  <div>
                    <button onClick={() => setEditing(f)} className="min-h-11 px-3 text-sm font-semibold text-kd-green-deep">Edit</button>
                    <button onClick={() => setDeleting(f)} className="min-h-11 px-3 text-sm font-semibold text-kd-red-deep">Delete</button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      {editing && (
        <Modal title={editing.id ? `Edit ${editing.name}` : "Add food item"} onClose={() => setEditing(null)}>
          <FoodForm food={editing.id ? editing : null} categories={categories}
            onClose={() => setEditing(null)} onSaved={(m) => { setEditing(null); say(m); reload(); }} />
        </Modal>
      )}

      {deleting && (
        <Modal title="Remove this item?" onClose={() => setDeleting(null)}>
          <div className="mb-5 flex items-center gap-3 rounded-2xl bg-neutral-50 p-3">
            <FoodImage food={deleting} className="h-14 w-14 rounded-xl" />
            <div><p className="font-medium">{deleting.name}</p><p className="text-sm text-kd-mute">{tk(deleting.price)} · {deleting.category}</p></div>
          </div>
          <p className="mb-5 text-sm text-kd-mute">Students will no longer see it on the menu. This can’t be undone.</p>
          <div className="flex gap-3">
            <button onClick={() => setDeleting(null)} className="min-h-11 flex-1 rounded-full border border-kd-line font-semibold">Keep item</button>
            <button onClick={confirmDelete} className="min-h-11 flex-1 rounded-full bg-kd-red-deep font-semibold text-white">Remove item</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
