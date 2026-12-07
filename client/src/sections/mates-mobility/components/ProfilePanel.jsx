// This component lets a student manage their Mates & Mobility matching profile and view ratings.
import { useState } from "react";
import { CLEAN_OPTIONS, GENDERS, SLEEP_OPTIONS, SMOKING_OPTIONS } from "../constants";

const inputCls = "min-h-10 w-full rounded-xl border border-kd-line bg-white px-3 py-2 text-sm";

export default function ProfilePanel({ profile, areas, onSave }) {
  const [form, setForm] = useState({
    name: profile?.name || "",
    gender: profile?.gender || "Any",
    department: profile?.department || "",
    preferredArea: profile?.preferredArea || "BRACU Merul Badda",
    maxBudget: profile?.maxBudget ?? 500,
    preferredTime: profile?.preferredTime || "09:00",
    smoking: profile?.habits?.smoking || "Non-smoker",
    sleepSchedule: profile?.habits?.sleepSchedule || "Flexible",
    cleanliness: profile?.habits?.cleanliness || "Moderate",
    contactPhone: profile?.contactPhone || "",
    contactNote: profile?.contactNote || "",
  });
  const [saving, setSaving] = useState(false);

  // This function submits the updated profile preferences to the backend.
  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    try {
      await onSave({
        name: form.name,
        gender: form.gender,
        department: form.department,
        preferredArea: form.preferredArea,
        maxBudget: Number(form.maxBudget || 0),
        preferredTime: form.preferredTime,
        habits: {
          smoking: form.smoking,
          sleepSchedule: form.sleepSchedule,
          cleanliness: form.cleanliness,
        },
        contactPhone: form.contactPhone,
        contactNote: form.contactNote,
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="grid gap-6 lg:grid-cols-3">
      <div className="rounded-3xl border border-kd-line bg-amber-50/40 p-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-kd-mute">Reputation</p>
        <h2 className="mt-1 text-xl font-bold">{profile?.name || "Your Profile"}</h2>
        <p className="mt-1 text-sm text-kd-mute">{profile?.email}</p>
        <div className="mt-5 rounded-2xl border border-kd-line bg-white p-4">
          <p className="text-sm text-kd-mute">Average Participant Rating</p>
          <p className="mt-1 text-3xl font-bold text-kd-green-deep">
            {profile?.ratingCount ? `${profile.avgRating} / 5` : "No ratings yet"}
          </p>
          <p className="mt-1 text-xs text-kd-mute">{profile?.ratingCount || 0} completed meetup review(s)</p>
        </div>
        <p className="mt-4 text-xs text-kd-mute">
          Your preferences power the rule-based match score on every post. Contact details stay hidden until a match is accepted.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 rounded-3xl border border-kd-line bg-white p-6 lg:col-span-2">
        <h3 className="text-lg font-bold">Matching Preferences & Contact Info</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm">
            <span className="mb-1 block font-medium">Display Name</span>
            <input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-medium">Gender</span>
            <select className={inputCls} value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
              {GENDERS.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-medium">Department</span>
            <input className={inputCls} placeholder="e.g. CSE, BBA, EEE" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-medium">Preferred Area</span>
            <select className={inputCls} value={form.preferredArea} onChange={(e) => setForm({ ...form, preferredArea: e.target.value })}>
              {areas.map((a) => <option key={a.name} value={a.name}>{a.name}</option>)}
            </select>
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-medium">Max Budget (BDT)</span>
            <input type="number" min="0" className={inputCls} value={form.maxBudget} onChange={(e) => setForm({ ...form, maxBudget: e.target.value })} />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-medium">Usual Preferred Time</span>
            <input type="time" className={inputCls} value={form.preferredTime} onChange={(e) => setForm({ ...form, preferredTime: e.target.value })} />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-medium">Smoking Habit</span>
            <select className={inputCls} value={form.smoking} onChange={(e) => setForm({ ...form, smoking: e.target.value })}>
              {SMOKING_OPTIONS.filter((o) => o !== "Any").map((o) => <option key={o} value={o}>{o}</option>)}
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
          <label className="block text-sm">
            <span className="mb-1 block font-medium">Phone (shared only after match)</span>
            <input className={inputCls} placeholder="017xxxxxxxx" value={form.contactPhone} onChange={(e) => setForm({ ...form, contactPhone: e.target.value })} />
          </label>
        </div>
        <label className="block text-sm">
          <span className="mb-1 block font-medium">Contact Note (shared only after match)</span>
          <input className={inputCls} placeholder="e.g. WhatsApp preferred" value={form.contactNote} onChange={(e) => setForm({ ...form, contactNote: e.target.value })} />
        </label>
        <button disabled={saving} className="min-h-10 rounded-full bg-kd-green-deep px-6 py-2 text-sm font-semibold text-white disabled:opacity-60">
          {saving ? "Saving..." : "Save Profile"}
        </button>
      </form>
    </section>
  );
}
