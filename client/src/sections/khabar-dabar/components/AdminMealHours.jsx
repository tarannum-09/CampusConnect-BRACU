// This screen lets the KD admin choose individual meal hours or one shared window.
import { useEffect, useState } from "react";
import { api } from "../api";
import { Message } from "./shared";

const MEAL_CATEGORIES = ["Breakfast", "Lunch", "Kebab/Snack"];
const input = "min-h-11 w-full rounded-xl border border-kd-line px-4";

// ===== FEATURE: KD admin individual/shared meal-hour screen - START =====
export default function AdminMealHours() {
  const [mode, setMode] = useState("individual");
  const [hours, setHours] = useState([]);
  const [sharedHours, setSharedHours] = useState({ startTime: "00:00", endTime: "23:59", isOpen: true });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function loadHours() {
    setLoading(true);
    setError("");
    try {
      const schedule = await api.menuHours();
      if (!Array.isArray(schedule.hours) || !schedule.sharedHours || !Array.isArray(schedule.activeHours)) {
        throw new Error("Meal-hours settings are outdated. Restart the backend and reload this page.");
      }
      setMode(schedule.mode === "shared" ? "shared" : "individual");
      setHours(schedule.hours.map((meal, index) => ({ ...meal, category: MEAL_CATEGORIES[index] })));
      setSharedHours(schedule.sharedHours);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadHours();
  }, []);

  function changeMealTime(index, field, value) {
    setHours((current) => current.map((meal, mealIndex) => (
      mealIndex === index ? { ...meal, category: MEAL_CATEGORIES[index], [field]: value } : meal
    )));
  }

  function changeSharedTime(field, value) {
    setSharedHours((current) => ({ ...current, [field]: value }));
  }

  async function saveHours(event) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const schedule = mode === "shared"
        ? { mode, sharedHours: { startTime: sharedHours.startTime, endTime: sharedHours.endTime } }
        : {
          mode,
          hours: hours.map((meal, index) => ({
            category: MEAL_CATEGORIES[index],
            startTime: meal.startTime,
            endTime: meal.endTime,
          })),
        };
      const saved = await api.saveMenuHours(schedule);
      setMode(saved.mode);
      setHours(saved.hours.map((meal, index) => ({ ...meal, category: MEAL_CATEGORIES[index] })));
      setSharedHours(saved.sharedHours);
      setNotice(saved.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-semibold">Meal hours</h1>
      <p className="mb-5 mt-1 text-sm text-kd-mute">
        Choose individual meal times or one shared time gate for all meals. Shared hours may cross midnight; times use Bangladesh time.
      </p>
      {error && <div className="mb-4"><Message onRetry={loadHours}>{error}</Message></div>}
      {notice && <div className="mb-4"><Message tone="ok">{notice}</Message></div>}
      {loading ? <p className="py-10 text-center text-kd-mute">Loading meal hours…</p> : (
        <form onSubmit={saveHours} className="space-y-4">
          <div className="rounded-2xl border border-kd-line p-4">
            <h2 className="mb-3 text-lg font-semibold">Choose a time-gate mode</h2>
            <div className="flex flex-wrap gap-5">
              <label className="flex min-h-10 items-center gap-2 text-sm font-medium">
                <input type="radio" name="meal-hour-mode" value="individual"
                  checked={mode === "individual"} onChange={() => setMode("individual")} disabled={saving}
                  className="h-4 w-4 accent-kd-green-deep" />
                Individual meal hours
              </label>
              <label className="flex min-h-10 items-center gap-2 text-sm font-medium">
                <input type="radio" name="meal-hour-mode" value="shared"
                  checked={mode === "shared"} onChange={() => setMode("shared")} disabled={saving}
                  className="h-4 w-4 accent-kd-green-deep" />
                One shared window for all meals
              </label>
            </div>
          </div>

          {hours.map((meal, index) => (
            <section key={MEAL_CATEGORIES[index]} className={`rounded-2xl border border-kd-line p-4 ${mode !== "individual" ? "opacity-50" : ""}`}>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="rounded-full bg-kd-green-tint px-4 py-1 text-lg font-semibold text-kd-green-deep">
                  {MEAL_CATEGORIES[index]}
                </h2>
                <p className="text-sm text-kd-mute">{meal.isOpen ? "Open now" : "Closed now"}</p>
              </div>
              <fieldset disabled={mode !== "individual" || saving} className="grid gap-3 sm:grid-cols-2">
                <label className="text-sm font-medium">
                  Opens at
                  <input className={`${input} mt-1`} type="time" value={meal.startTime}
                    onChange={(event) => changeMealTime(index, "startTime", event.target.value)} required />
                </label>
                <label className="text-sm font-medium">
                  Closes at
                  <input className={`${input} mt-1`} type="time" value={meal.endTime}
                    onChange={(event) => changeMealTime(index, "endTime", event.target.value)} required />
                </label>
              </fieldset>
            </section>
          ))}

          <section className={`rounded-2xl border border-kd-line p-4 ${mode !== "shared" ? "opacity-50" : ""}`}>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="rounded-full bg-kd-green-tint px-4 py-1 text-lg font-semibold text-kd-green-deep">
                All meals
              </h2>
              <p className="text-sm text-kd-mute">{sharedHours.isOpen ? "Open now" : "Closed now"}</p>
            </div>
            <p className="mb-3 text-sm text-kd-mute">This single window applies to Breakfast, Lunch, and Kebab/Snack.</p>
            <fieldset disabled={mode !== "shared" || saving} className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-medium">
                Opens at
                <input className={`${input} mt-1`} type="time" value={sharedHours.startTime}
                  onChange={(event) => changeSharedTime("startTime", event.target.value)} required />
              </label>
              <label className="text-sm font-medium">
                Closes at
                <input className={`${input} mt-1`} type="time" value={sharedHours.endTime}
                  onChange={(event) => changeSharedTime("endTime", event.target.value)} required />
              </label>
            </fieldset>
          </section>

          <button disabled={saving || loading || hours.length !== 3}
            className="min-h-11 rounded-full bg-kd-green-deep px-6 font-semibold text-white disabled:opacity-60">
            {saving ? "Saving…" : mode === "shared" ? "Save shared hours for all meals" : "Save individual meal hours"}
          </button>
        </form>
      )}
    </section>
  );
}
// ===== FEATURE: KD admin individual/shared meal-hour screen - END =====
