// This component renders the collapsible Study Section filter panel (type, status, category, course-code tag).
import { ALL_STATUSES, CATEGORIES, COURSES, stBtnGhost, stBtnSm, stCard, stInput } from "../utils";

// Toggles one item inside a filter string array.
function toggleItem(list, value) {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

// Displays filter controls with course codes serving as the single unified Tag filter.
export default function BrowseFilters({ type, statuses, courses, categories, statusCounts, onUpdate }) {
  const activeCount = (type ? 1 : 0) + statuses.length + categories.length + courses.length;

  // Adds a custom course-code tag (e.g. CSE330) into the unified course filter list.
  function addCustomCourseCode(event) {
    event.preventDefault();
    const input = new FormData(event.currentTarget).get("courseCode");
    const code = String(input || "").trim().toUpperCase();
    if (!code) return;
    if (!courses.includes(code)) onUpdate({ course: [...courses, code], tag: "" });
    event.currentTarget.reset();
  }

  return (
    <div className={`${stCard} p-5`}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-semibold">Topic Filters {activeCount > 0 && <span className="ml-1 text-xs font-medium text-indigo-600">({activeCount} active)</span>}</h2>
        <button type="button" onClick={() => onUpdate({ type: "", status: "", course: "", category: "", tag: "" })} className="text-sm font-medium text-indigo-600 hover:underline">
          Clear filters
        </button>
      </div>

      <div className="mt-4 grid gap-5 md:grid-cols-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-kd-mute">Request type</p>
          <div className="mt-2 grid grid-cols-3 rounded-xl bg-neutral-100 p-1 text-sm">
            {["", "Unpaid", "Paid"].map((item) => (
              <button
                type="button"
                key={item || "all"}
                onClick={() => onUpdate({ type: item })}
                className={`rounded-lg py-1.5 font-medium ${type === item ? "bg-white shadow-sm" : "text-kd-mute"}`}
              >
                {item || "All"}
              </button>
            ))}
          </div>

          <p className="mt-5 text-xs font-semibold uppercase tracking-wide text-kd-mute">Category</p>
          <div className="mt-2 grid grid-cols-2 gap-1">
            {CATEGORIES.map((c) => (
              <label key={c} className="flex cursor-pointer items-center gap-2 py-1 text-sm">
                <input type="checkbox" checked={categories.includes(c)} onChange={() => onUpdate({ category: toggleItem(categories, c) })} className="h-4 w-4 rounded accent-indigo-600" />
                <span>{c}</span>
              </label>
            ))}
          </div>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-kd-mute">Status</p>
          <div className="mt-2 grid grid-cols-2 gap-1">
            {ALL_STATUSES.map((s) => (
              <label key={s} className="flex cursor-pointer items-center gap-2 py-1 text-sm">
                <input type="checkbox" checked={statuses.includes(s)} onChange={() => onUpdate({ status: toggleItem(statuses, s) })} className="h-4 w-4 rounded accent-indigo-600" />
                <span className="flex-1 truncate">{s}</span>
                <span className="text-xs text-kd-mute tabular-nums">{statusCounts[s] ?? ""}</span>
              </label>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-5 border-t border-kd-line pt-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-kd-mute">Tag (Course code)</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {COURSES.map((c) => {
            const active = courses.includes(c.code);
            return (
              <button
                key={c.code}
                type="button"
                onClick={() => onUpdate({ course: toggleItem(courses, c.code), tag: "" })}
                className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                  active ? "border-indigo-600 bg-indigo-600 text-white" : "border-kd-line bg-white text-kd-ink hover:bg-neutral-50"
                }`}
              >
                #{c.code}
              </button>
            );
          })}
          {courses
            .filter((code) => !COURSES.some((c) => c.code === code))
            .map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => onUpdate({ course: courses.filter((x) => x !== code), tag: "" })}
                className="rounded-full border border-indigo-600 bg-indigo-600 px-3 py-1 text-xs font-semibold text-white"
              >
                #{code} ✕
              </button>
            ))}
        </div>
        <form onSubmit={addCustomCourseCode} className="mt-3 flex max-w-xs gap-2">
          <input name="courseCode" placeholder="Other course code (e.g. CSE330)" className={`${stInput} py-1.5 text-xs`} />
          <button type="submit" className={`${stBtnGhost} ${stBtnSm} shrink-0`}>Add</button>
        </form>
      </div>
    </div>
  );
}
