// Module 2, feature 1: search shops or items by keyword and filter by category, price and rating.
// Results are shown in a Pinterest-style masonry grid.
import { useEffect, useState } from "react";
import { bzApi } from "../api";
import { ui } from "../constants";
import BusinessCard from "./BusinessCard";
import BusinessDetail from "./BusinessDetail";
import FilterBar from "./FilterBar";
import ProductCard from "./ProductCard";

const START_FILTERS = { mode: "products", keyword: "", category: "", minRating: "", minPrice: "", maxPrice: "" };

export default function BrowsePanel({ categories, onAddToCart, showError, showNotice }) {
  const [filters, setFilters] = useState(START_FILTERS);
  const [businesses, setBusinesses] = useState([]);
  const [products, setProducts] = useState([]);
  const [openBusinessId, setOpenBusinessId] = useState("");
  const [loading, setLoading] = useState(false);

  // Ask the server for results that match the current filters.
  async function search() {
    setLoading(true);
    try {
      const { mode, ...rest } = filters;
      if (mode === "businesses") {
        const result = await bzApi.searchBusinesses({ keyword: rest.keyword, category: rest.category, minRating: rest.minRating });
        setBusinesses(result.businesses);
      } else {
        const result = await bzApi.searchProducts(rest);
        setProducts(result.products);
      }
    } catch (error) {
      showError(error.message);
    } finally {
      setLoading(false);
    }
  }

  // Search again straight away when the mode or a category chip changes.
  useEffect(() => {
    search();
  }, [filters.mode, filters.category]);

  if (openBusinessId) {
    return <BusinessDetail businessId={openBusinessId} onBack={() => setOpenBusinessId("")} onAddToCart={onAddToCart} showError={showError} showNotice={showNotice} />;
  }

  const results = filters.mode === "businesses" ? businesses : products;
  return (
    <div>
      <FilterBar filters={filters} setFilters={setFilters} categories={categories} onSearch={search} />
      {loading && <p className={ui.muted}>Looking...</p>}
      {!loading && results.length === 0 && <p className="py-16 text-center text-stone-500">Nothing here yet. Try another word or category.</p>}
      <div className="columns-2 gap-5 md:columns-3 lg:columns-4">
        {filters.mode === "businesses" && businesses.map((business) => (
          <BusinessCard key={business._id} business={business} onOpen={setOpenBusinessId} />
        ))}
        {filters.mode === "products" && products.map((product) => (
          <ProductCard key={product._id} product={product} onOpenBusiness={setOpenBusinessId} onAdd={(item) => onAddToCart(item, product.business)} />
        ))}
      </div>
    </div>
  );
}
