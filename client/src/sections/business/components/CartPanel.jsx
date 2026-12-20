// Module 3, feature 1: the cart (items from one business) and the order form.
import { useState } from "react";
import { bzApi } from "../api";
import { ui } from "../constants";
import { money } from "../utils";

// The earliest time a buyer may pick: now, in the datetime-local input format.
function nowForInput() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export default function CartPanel({ cart, setQuantity, clearCart, onOrdered, showError }) {
  const [fulfillment, setFulfillment] = useState("pickup");
  const [preferredPlace, setPreferredPlace] = useState("");
  const [preferredDateTime, setPreferredDateTime] = useState("");
  const [note, setNote] = useState("");
  const [placing, setPlacing] = useState(false);

  let total = 0;
  for (const row of cart.items) total += row.product.price * row.quantity;

  // Send the order to the server.
  async function placeOrder(event) {
    event.preventDefault();
    setPlacing(true);
    try {
      const result = await bzApi.placeOrder({
        businessId: cart.business._id,
        items: cart.items.map((row) => ({ productId: row.product._id, quantity: row.quantity })),
        fulfillment,
        preferredPlace,
        preferredDateTime: new Date(preferredDateTime).toISOString(),
        note,
      });
      onOrdered(`${result.message} Order number: ${result.order.orderNumber}`);
    } catch (error) {
      showError(error.message);
    } finally {
      setPlacing(false);
    }
  }

  if (cart.items.length === 0) return <p className={ui.muted}>Your cart is empty. Add items from Browse (one business per order).</p>;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <section className={ui.card}>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-serif text-xl text-stone-900">Cart · {cart.business.businessName}</h2>
          <button type="button" className={ui.danger} onClick={clearCart}>Empty cart</button>
        </div>
        {cart.items.map((row) => (
          <div key={row.product._id} className="flex items-center justify-between gap-2 border-b border-stone-100 py-2">
            <div>
              <p className="font-semibold">{row.product.productName}</p>
              <p className={ui.muted}>{money(row.product.price)} each · {row.product.stockQuantity} in stock</p>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" className={ui.button} onClick={() => setQuantity(row.product, row.quantity - 1)} aria-label="Less">−</button>
              <span className="w-6 text-center">{row.quantity}</span>
              <button type="button" className={ui.button} disabled={row.quantity >= row.product.stockQuantity} onClick={() => setQuantity(row.product, row.quantity + 1)} aria-label="More">+</button>
            </div>
          </div>
        ))}
        <p className="mt-3 text-right font-serif text-xl text-stone-900">Total {money(total)}</p>
      </section>

      <form onSubmit={placeOrder} className={`${ui.card} grid gap-3`}>
        <h2 className="font-serif text-xl text-stone-900">Order details</h2>
        <label className={ui.label}>Pickup or delivery
          <select className={ui.input} value={fulfillment} onChange={(e) => setFulfillment(e.target.value)}>
            <option value="pickup">Pickup (cash on pickup)</option>
            <option value="delivery">Delivery (cash on delivery)</option>
          </select>
        </label>
        <label className={ui.label}>{fulfillment === "pickup" ? "Preferred pickup place *" : "Delivery address *"}
          <input className={ui.input} value={preferredPlace} onChange={(e) => setPreferredPlace(e.target.value)} placeholder="e.g. BRACU UB, 4th floor lobby" maxLength={300} required />
        </label>
        <label className={ui.label}>Preferred date and time *
          <input className={ui.input} type="datetime-local" min={nowForInput()} value={preferredDateTime} onChange={(e) => setPreferredDateTime(e.target.value)} required />
        </label>
        <label className={ui.label}>Note for the owner
          <input className={ui.input} value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} />
        </label>
        <p className={ui.muted}>Payment: cash. The owner accepts your order first, then stock is reserved for you.</p>
        <button className={ui.primary} disabled={placing}>{placing ? "Placing..." : `Place order · ${money(total)}`}</button>
      </form>
    </div>
  );
}
