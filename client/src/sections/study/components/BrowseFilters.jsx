// This component renders the Study Section browse sidebar filters (type, status, course, category, tag).
import { ALL_STATUSES, CATEGORIES, COURSES, stCard, stInput } from "../utils";

// Toggles one item inside a filter string array.
function toggleItem(list, value) {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

// Displays filter controls for request type, status, course, category, and tag.
export default function BrowseFilters({ type, statuses, courses, categories, tag, statusCounts, onUpdate }) {
  return (
    <div className={`${stCard} p-5`}>
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">Filters</h2>
        <button type="button" onClick={() => onUpdate({ type: "", status: "", course: "", category: "", tag: "" })} className="text-sm font-medium text-indigo-600">
          Clear all
        </button>
      </div>

      <p className="mt-5 text-xs font-semibold uppercase tracking-wide text-kd-mute">Request type</p>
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

      <p className="mt-5 border-t border-kd-line pt-5 text-xs font-semibold uppercase tracking-wide text-kd-mute">Status</p>
      <div className="mt-2 space-y-1">
        {ALL_STATUSES.map((s) => (
          <label key={s} className="flex cursor-pointer items-center gap-2.5 py-1 text-sm">
            <input type="checkbox" checked={statuses.includes(s)} onChange={() => onUpdate({ status: toggleItem(statuses, s) })} className="h-4 w-4 rounded accent-indigo-600" />
            <span className="flex-1">{s}</span>
            <span className="text-xs text-kd-mute tabular-nums">{statusCounts[s] ?? ""}</span>
          </label>
        ))}
      </div>

      <p className="mt-5 border-t border-kd-line pt-5 text-xs font-semibold uppercase tracking-wide text-kd-mute">Category</p>
      <div className="mt-2 space-y-1">
        {CATEGORIES.map((c) => (
          <label key={c} className="flex cursor-pointer items-center gap-2.5 py-1 text-sm">
            <input type="checkbox" checked={categories.includes(c)} onChange={() => onUpdate({ category: toggleItem(categories, c) })} className="h-4 w-4 rounded accent-indigo-600" />
            <span>{c}</span>
          </label>
        ))}
      </div>

      <p className="mt-5 border-t border-kd-line pt-5 text-xs font-semibold uppercase tracking-wide text-kd-mute">Course</p>
      <div className="mt-2 space-y-1">
        {COURSES.map((c) => (
          <label key={c.code} className="flex cursor-pointer items-start gap-2.5 py-1 text-sm">
            <input type="checkbox" checked={courses.includes(c.code)} onChange={() => onUpdate({ course: toggleItem(courses, c.code) })} className="mt-0.5 h-4 w-4 rounded accent-indigo-600" />
            <span>{c.code} · {c.name}</span>
          </label>
        ))}
      </div>

      <p className="mt-5 border-t border-kd-line pt-5 text-xs font-semibold uppercase tracking-wide text-kd-mute">Tag</p>
      <form
        className="mt-2"
        onSubmit={(e) => {
          e.preventDefault();
          onUpdate({ tag: new FormData(e.currentTarget).get("tag").trim().toLowerCase() });
        }}
      >
        <input name="tag" key={tag} defaultValue={tag} placeholder="e.g. dijkstra" className={stInput} />
      </form>
    </div>
  );
}
