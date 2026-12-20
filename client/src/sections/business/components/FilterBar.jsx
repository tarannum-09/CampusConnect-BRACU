// Module 2: big search box, category chips, and a "Filters" drawer for price range and minimum rating.
import { useState } from "react";
import { ui } from "../constants";

export default function FilterBar({ filters, setFilters, categories, onSearch }) {
  const [open, setOpen] = useState(false);

  // Change one filter value.
  function setField(name, value) {
    setFilters({ ...filters, [name]: value });
  }

  // Search when the form is submitted (Enter or the Search button).
  function submit(event) {
    event.preventDefault();
    onSearch();
  }

  return (
    <div className="mb-6">
      <form onSubmit={submit} className="flex flex-wrap items-center gap-2">
        <div className="flex min-w-0 flex-1 items-center rounded-full bg-white px-5 shadow-[0_2px_12px_rgba(60,40,20,0.08)]">
          <span className="text-stone-400" aria-hidden="true">⌕</span>
          <input
            className="min-h-12 w-full bg-transparent px-3 text-[15px] focus:outline-none"
            value={filters.keyword}
            onChange={(e) => setField("keyword", e.target.value)}
            placeholder={filters.mode === "products" ? "Search cakes, kurtis, tutoring..." : "Search shops..."}
            aria-label="Search"
          />
          <button className="text-sm font-medium text-[#b5482f]">Search</button>
        </div>
        <div className="flex rounded-full bg-white p-1 shadow-[0_2px_12px_rgba(60,40,20,0.08)]">
          {[["products", "Items"], ["businesses", "Shops"]].map(([mode, label]) => (
            <button key={mode} type="button" onClick={() => setField("mode", mode)}
              className={`rounded-full px-4 py-2 text-sm ${filters.mode === mode ? "bg-stone-900 text-white" : "text-stone-600"}`}>{label}</button>
          ))}
        </div>
        <button type="button" className={`${ui.button} bg-white shadow-[0_2px_12px_rgba(60,40,20,0.08)]`} onClick={() => setOpen(!open)}>Filters</button>
      </form>

      <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
        {["", ...categories].map((category) => (
          <button key={category || "all"} type="button" onClick={() => setField("category", category)}
            className={`${ui.chip} ${filters.category === category ? "bg-stone-900 text-white" : "bg-[#efe6dc] text-stone-700 hover:bg-[#e6d9cb]"}`}>
            {category || "All"}
          </button>
        ))}
      </div>

      {open && (
        <form onSubmit={submit} className={`${ui.card} mt-3 grid gap-3 sm:grid-cols-4`}>
          <label className={ui.label}>Minimum rating
            <select className={ui.input} value={filters.minRating} onChange={(e) => setField("minRating", e.target.value)}>
              <option value="">Any</option>
              <option value="3">3★ and up</option>
              <option value="4">4★ and up</option>
              <option value="4.5">4.5★ and up</option>
            </select>
          </label>
          {filters.mode === "products" && (
            <>
              <label className={ui.label}>Min price (৳)
                <input className={ui.input} type="number" min="0" value={filters.minPrice} onChange={(e) => setField("minPrice", e.target.value)} />
              </label>
              <label className={ui.label}>Max price (৳)
                <input className={ui.input} type="number" min="0" value={filters.maxPrice} onChange={(e) => setField("maxPrice", e.target.value)} />
              </label>
            </>
          )}
          <div className="flex items-end"><button className={ui.primary}>Apply filters</button></div>
        </form>
      )}
    </div>
  );
}
