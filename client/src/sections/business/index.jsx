// This component mounts the whole Business Section (owner: Shah Ma Saiyara Srija) inside CampusConnect.
// It keeps the open tab and the cart, and shows one screen per tab.
import { useEffect, useState } from "react";
import { getAuth } from "../../shared/authApi";
import { bzApi } from "./api";
import { ui } from "./constants";
import AdminApprovals from "./components/AdminApprovals";
import AnalyticsPanel from "./components/AnalyticsPanel";
import BrowsePanel from "./components/BrowsePanel";
import CartPanel from "./components/CartPanel";
import InquiriesPanel from "./components/InquiriesPanel";
import MessageBanner from "./components/MessageBanner";
import MyBusinessPanel from "./components/MyBusinessPanel";
import MyOrders from "./components/MyOrders";
import OwnerOrders from "./components/OwnerOrders";
import SectionTabs from "./components/SectionTabs";

const EMPTY_CART = { business: null, items: [] };

export default function BusinessSection({ isAdmin: isAdminProp } = {}) {
  const auth = getAuth();
  const isAdmin = typeof isAdminProp === "boolean"
    ? isAdminProp
    : auth?.user?.role === "campus_admin" ||
      (auth?.user?.role === "admin" && auth?.user?.section === "business");

  const [tab, setTab] = useState("browse");
  const [categories, setCategories] = useState([]);
  const [cart, setCart] = useState(EMPTY_CART);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    bzApi.categories().then((result) => setCategories(result.categories)).catch((problem) => setError(problem.message));
  }, []);

  // Show an error message (and hide any success message).
  function showError(message) {
    setNotice("");
    setError(message);
  }

  // Show a success message (and hide any error message).
  function showNotice(message) {
    setError("");
    setNotice(message);
  }

  // Add one item to the cart. A cart holds items from one business only.
  function addToCart(product, business) {
    if (cart.business && cart.business._id !== business._id) {
      if (!window.confirm(`Your cart has items from ${cart.business.businessName}. Empty it and start a new cart?`)) return;
      setCart({ business, items: [{ product, quantity: 1 }] });
      showNotice(`${product.productName} added to cart`);
      return;
    }
    const existing = cart.items.find((row) => row.product._id === product._id);
    if (existing) {
      setQuantity(product, existing.quantity + 1);
    } else {
      setCart({ business, items: [...cart.items, { product, quantity: 1 }] });
    }
    showNotice(`${product.productName} added to cart`);
  }

  // Set how many of one item are in the cart (0 removes it, never more than the stock).
  function setQuantity(product, quantity) {
    const safe = Math.min(Math.max(quantity, 0), product.stockQuantity);
    const items = cart.items
      .map((row) => (row.product._id === product._id ? { ...row, quantity: safe } : row))
      .filter((row) => row.quantity > 0);
    setCart(items.length ? { ...cart, items } : EMPTY_CART);
  }

  // After an order is placed: empty the cart and open "My Orders".
  function ordered(message) {
    setCart(EMPTY_CART);
    showNotice(message);
    setTab("my-orders");
  }

  // Switch tab and clear old messages.
  function changeTab(nextTab) {
    setError("");
    setNotice("");
    setTab(nextTab);
  }

  let cartCount = 0;
  for (const row of cart.items) cartCount += row.quantity;
  const shared = { showError, showNotice };

  return (
    <div className={ui.page}>
    <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <a href="/dashboard" className="text-sm text-stone-500 hover:text-stone-900">← CampusConnect</a>
          <h1 className="mt-1 font-serif text-4xl text-stone-900">Campus Market</h1>
          <p className="mt-1 text-stone-500">Small shops run by BRACU students: cakes, crafts, tutoring and more.</p>
        </div>
        {cartCount > 0 && tab !== "cart" && (
          <button type="button" className={ui.primary} onClick={() => changeTab("cart")}>Cart · {cartCount}</button>
        )}
      </header>
      <SectionTabs tab={tab} onChange={changeTab} isAdmin={isAdmin} cartCount={cartCount} />
      <MessageBanner error={error} notice={notice} onClose={() => { setError(""); setNotice(""); }} />

      {tab === "browse" && <BrowsePanel categories={categories} onAddToCart={addToCart} {...shared} />}
      {tab === "cart" && <CartPanel cart={cart} setQuantity={setQuantity} clearCart={() => setCart(EMPTY_CART)} onOrdered={ordered} showError={showError} />}
      {tab === "my-orders" && <MyOrders {...shared} />}
      {tab === "inquiries" && <InquiriesPanel {...shared} />}
      {tab === "my-business" && <MyBusinessPanel categories={categories} {...shared} />}
      {tab === "business-orders" && <OwnerOrders {...shared} />}
      {tab === "analytics" && <AnalyticsPanel showError={showError} />}
      {tab === "approvals" && isAdmin && <AdminApprovals {...shared} />}
    </main>
    </div>
  );
}
