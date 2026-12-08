// This component renders the Study Section search bar, sort selector, and active filter chips.
import { stChip } from "../utils";

const SORTS = [
  { value: "newest", label: "Newest" },
  { value: "oldest", label: "Oldest" },
  { value: "most_answers", label: "Most answers" },
  { value: "relevance", label: "Best match" },
];

// Displays the keyword search box, sort dropdown, active filter chips, and total count.
export default function BrowseSearchBar({ search, onSearchChange, sort, q, activeChips, loading, shown, total, onSortChange }) {
  return (
    <>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row">
        <label className="flex flex-1 items-center gap-2.5 rounded-xl border border-kd-line bg-white px-3.5 py-2.5 focus-within:border-indigo-600">
          <input value={search} onChange={(e) => onSearchChange(e.target.value)} placeholder="Search titles, descriptions, tags & courses" className="w-full bg-transparent text-sm outline-none" />
          {search && <button type="button" onClick={() => onSearchChange("")} className="text-xs font-semibold text-kd-mute">✕</button>}
        </label>
        <label className="flex items-center gap-1 rounded-xl border border-kd-line bg-white px-3 text-sm">
          <span className="text-kd-mute">Sort:</span>
          <select value={sort} onChange={(e) => onSortChange(e.target.value)} className="bg-transparent py-2.5 font-semibold outline-none">
            {SORTS.filter((s) => s.value !== "relevance" || q).map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </label>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
        {activeChips.map((chip) => (
          <button key={chip.label} type="button" onClick={chip.remove} className={`${stChip} border border-kd-line bg-white py-1`}>
            {chip.label} ✕
          </button>
        ))}
        <span className="ml-auto text-kd-mute">{!loading && `Showing ${shown} of ${total} topics`}</span>
      </div>
    </>
  );
}
