// This component renders the create and edit form for Mates & Mobility posts.
import { useEffect, useState } from "react";
import { CATEGORIES, CATEGORY_HINTS, CLEAN_OPTIONS, GENDERS, SLEEP_OPTIONS, SMOKING_OPTIONS } from "../constants";
import { loadGoogleMaps } from "../googleMapsLoader";

const inputCls = "min-h-10 w-full rounded-xl border border-kd-line bg-white px-3 py-2 text-sm";

export default function PostForm({ areas, initialPost, onSubmit, onCancel }) {
  const defaultArea = areas[0] || { name: "BRACU Merul Badda", lat: 23.7726, lng: 90.4253 };
  const today = new Date().toLocaleDateString("en-CA");

  const [form, setForm] = useState({
    category: initialPost?.category || "Transport",
    title: initialPost?.title || "",
    purpose: initialPost?.purpose || "",
    area: initialPost?.area || defaultArea.name,
    pickupPlace: initialPost?.pickupPlace || "",
    destinationPlace: initialPost?.destinationPlace || "",
    lat: initialPost?.lat ?? defaultArea.lat,
    lng: initialPost?.lng ?? defaultArea.lng,
    eventDate: initialPost?.eventDate || today,
    eventTime: initialPost?.eventTime || "09:00",
    seatsNeeded: initialPost?.seatsNeeded ?? 2,
    genderPreference: initialPost?.genderPreference || "Any",
    department: initialPost?.department || "",
    budget: initialPost?.budget ?? 0,
    smoking: initialPost?.habits?.smoking || "Any",
    sleepSchedule: initialPost?.habits?.sleepSchedule || "Flexible",
    cleanliness: initialPost?.habits?.cleanliness || "Moderate",
    habitNotes: initialPost?.habits?.notes || "",
    companionsNote: initialPost?.companionsNote || "",
    contactPhone: initialPost?.contactPhone || "",
    contactNote: initialPost?.contactNote || "",
  });
  const [saving, setSaving] = useState(false);
  const hints = CATEGORY_HINTS[form.category] || CATEGORY_HINTS.Transport;

  useEffect(() => {
    let active = true;
    loadGoogleMaps().then((maps) => {
      const input = document.getElementById("mm-places-input");
      if (!active || !maps?.places || !input) return;
      const autocomplete = new maps.places.Autocomplete(input, { componentRestrictions: { country: "bd" } });
      autocomplete.addListener("place_changed", () => {
        const place = autocomplete.getPlace();
        const loc = place.geometry?.location;
        setForm((prev) => ({
          ...prev,
          destinationPlace: place.name || place.formatted_address || prev.destinationPlace,
          lat: loc ? loc.lat() : prev.lat,
          lng: loc ? loc.lng() : prev.lng,
        }));
      });
    });
    return () => { active = false; };
  }, []);

  // This function updates the chosen area and auto-fills matching map coordinates.
  function handleAreaChange(name) {
    const found = areas.find((a) => a.name === name);
    setForm({
      ...form,
      area: name,
      lat: found ? found.lat : form.lat,
      lng: found ? found.lng : form.lng,
    });
  }

  // This function submits the validated mate post form to create or update a post.
  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    try {
      await onSubmit({
        category: form.category,
        title: form.title,
        purpose: form.purpose,
        area: form.area,
        pickupPlace: form.pickupPlace,
        destinationPlace: form.destinationPlace,
        lat: Number(form.lat),
        lng: Number(form.lng),
        eventDate: form.eventDate,
        eventTime: form.eventTime,
        seatsNeeded: Number(form.seatsNeeded),
        genderPreference: form.genderPreference,
        department: form.department,
        budget: form.category === "Roommate" ? 0 : Number(form.budget || 0),
        habits: {
          smoking: form.smoking,
          sleepSchedule: form.sleepSchedule,
          cleanliness: form.cleanliness,
          notes: form.habitNotes,
        },
        companionsNote: form.companionsNote,
        contactPhone: form.contactPhone,
        contactNote: form.contactNote,
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-3xl border border-kd-line bg-white p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold">{initialPost ? "Edit Mate Request" : "Post a Mate Request"}</h2>
        {onCancel && (
          <button type="button" onClick={onCancel} className="rounded-full border border-kd-line px-4 py-1.5 text-sm font-semibold">
            Cancel
          </button>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <label className="block text-sm">
          <span className="mb-1 block font-medium">Category</span>
          <select className={inputCls} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        <label className="block text-sm sm:col-span-2">
          <span className="mb-1 block font-medium">Post Title</span>
          <input className={inputCls} placeholder={hints.title} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
        </label>
        <label className="block text-sm sm:col-span-2 lg:col-span-3">
          <span className="mb-1 block font-medium">Why / Purpose</span>
          <textarea rows="2" className={inputCls} placeholder={hints.purpose} value={form.purpose} onChange={(e) => setForm({ ...form, purpose: e.target.value })} required />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-medium">Area</span>
          <select className={inputCls} value={form.area} onChange={(e) => handleAreaChange(e.target.value)}>
            {areas.map((a) => <option key={a.name} value={a.name}>{a.name}</option>)}
          </select>
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-medium">{hints.pickupLabel}</span>
          <input className={inputCls} placeholder={hints.pickupPlaceholder} value={form.pickupPlace} onChange={(e) => setForm({ ...form, pickupPlace: e.target.value })} />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-medium">{hints.destLabel}</span>
          <input id="mm-places-input" className={inputCls} placeholder={hints.destPlaceholder} value={form.destinationPlace} onChange={(e) => setForm({ ...form, destinationPlace: e.target.value })} />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-medium">Map Latitude</span>
          <input type="number" step="any" className={inputCls} value={form.lat} onChange={(e) => setForm({ ...form, lat: e.target.value })} />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-medium">Map Longitude</span>
          <input type="number" step="any" className={inputCls} value={form.lng} onChange={(e) => setForm({ ...form, lng: e.target.value })} />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-medium">Date</span>
          <input type="date" className={inputCls} value={form.eventDate} onChange={(e) => setForm({ ...form, eventDate: e.target.value })} required />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-medium">Time</span>
          <input type="time" className={inputCls} value={form.eventTime} onChange={(e) => setForm({ ...form, eventTime: e.target.value })} required />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-medium">{hints.seatsLabel}</span>
          <input type="number" min="1" max="20" className={inputCls} value={form.seatsNeeded} onChange={(e) => setForm({ ...form, seatsNeeded: e.target.value })} required />
        </label>
        {!hints.hideBudget && (
          <label className="block text-sm">
            <span className="mb-1 block font-medium">{hints.budgetLabel}</span>
            <input type="number" min="0" className={inputCls} value={form.budget} onChange={(e) => setForm({ ...form, budget: e.target.value })} />
          </label>
        )}
        <label className="block text-sm">
          <span className="mb-1 block font-medium">Gender Preference</span>
          <select className={inputCls} value={form.genderPreference} onChange={(e) => setForm({ ...form, genderPreference: e.target.value })}>
            {GENDERS.map((g) => <option key={g} value={g}>{g}</option>)}
          </select>
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-medium">Department Preference</span>
          <input className={inputCls} placeholder="Optional (e.g. CSE)" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-medium">Smoking Habit</span>
          <select className={inputCls} value={form.smoking} onChange={(e) => setForm({ ...form, smoking: e.target.value })}>
            {SMOKING_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-medium">Sleep Schedule</span>
          <select className={inputCls} value={form.sleepSchedule} onChange={(e) => setForm({ ...form, sleepSchedule: e.target.value })}>
            {SLEEP_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-medium">Cleanliness</span>
          <select className={inputCls} value={form.cleanliness} onChange={(e) => setForm({ ...form, cleanliness: e.target.value })}>
            {CLEAN_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        </label>
        <label className="block text-sm sm:col-span-2">
          <span className="mb-1 block font-medium">Who Accompanies Whom</span>
          <input className={inputCls} placeholder={hints.companions} value={form.companionsNote} onChange={(e) => setForm({ ...form, companionsNote: e.target.value })} />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-medium">Habit Notes</span>
          <input className={inputCls} placeholder={hints.habitNotes} value={form.habitNotes} onChange={(e) => setForm({ ...form, habitNotes: e.target.value })} />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-medium">Private Contact Phone</span>
          <input className={inputCls} placeholder="Unlocked after match acceptance" value={form.contactPhone} onChange={(e) => setForm({ ...form, contactPhone: e.target.value })} />
        </label>
        <label className="block text-sm sm:col-span-2">
          <span className="mb-1 block font-medium">Private Meetup Contact Note</span>
          <input className={inputCls} placeholder="Shared only with accepted mates" value={form.contactNote} onChange={(e) => setForm({ ...form, contactNote: e.target.value })} />
        </label>
      </div>

      <button disabled={saving} className="min-h-11 rounded-full bg-kd-green-deep px-6 py-2 text-sm font-semibold text-white disabled:opacity-60">
        {saving ? "Saving..." : initialPost ? "Save Changes" : "Publish Mate Request"}
      </button>
    </form>
  );
}
