// Module 2: search box and filters (category, price range, minimum rating) for browsing.
import { ui } from "../constants";

export default function FilterBar({ filters, setFilters, categories, onSearch }) {
  // Change one filter value.
  function setField(name, value) {
    setFilters({ ...filters, [name]: value });
  }

  // Search when the form is submitted (Enter or button).
  function submit(event) {
    event.preventDefault();
    onSearch();
  }

  return (
    <form onSubmit={submit} className={`${ui.card} mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-6`}>
      <label className={`${ui.label} lg:col-span-2`}>Search
        <input className={ui.input} value={filters.keyword} onChange={(e) => setField("keyword", e.target.value)} placeholder="cake, tutoring, earrings..." />
      </label>
      <label className={ui.label}>Show
        <select className={ui.input} value={filters.mode} onChange={(e) => setField("mode", e.target.value)}>
          <option value="products">Items</option>
          <option value="businesses">Businesses</option>
        </select>
      </label>
      <label className={ui.label}>Category
        <select className={ui.input} value={filters.category} onChange={(e) => setField("category", e.target.value)}>
          <option value="">All</option>
          {categories.map((category) => <option key={category}>{category}</option>)}
        </select>
      </label>
      <label className={ui.label}>Min rating
        <select className={ui.input} value={filters.minRating} onChange={(e) => setField("minRating", e.target.value)}>
          <option value="">Any</option>
          <option value="3">3★ and up</option>
          <option value="4">4★ and up</option>
          <option value="4.5">4.5★ and up</option>
        </select>
      </label>
      {filters.mode === "products" && (
        <div className="grid grid-cols-2 gap-2">
          <label className={ui.label}>Min ৳
            <input className={ui.input} type="number" min="0" value={filters.minPrice} onChange={(e) => setField("minPrice", e.target.value)} />
          </label>
          <label className={ui.label}>Max ৳
            <input className={ui.input} type="number" min="0" value={filters.maxPrice} onChange={(e) => setField("maxPrice", e.target.value)} />
          </label>
        </div>
      )}
      <div className="flex items-end lg:col-span-6">
        <button className={ui.primary}>Search</button>
      </div>
    </form>
  );
}
