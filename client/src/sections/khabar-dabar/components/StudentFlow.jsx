// This screen handles Khabar Dabar cart, checkout, payment, and order status views.
import { useEffect, useState } from "react";
import { api } from "../api";
import { myOrderIds, rememberOrder } from "../cart";
import { FoodImage, Message, StatusBadge, prettyDate, prettyTime, tk } from "./shared";

const bigBtn = "flex min-h-12 w-full items-center justify-center rounded-full bg-kd-green-deep px-6 font-semibold text-white hover:bg-[#066a35] disabled:opacity-60";
const field = "min-h-11 w-full rounded-xl border border-kd-line px-4";
const Back = ({ to, children }) => <a href={to} className="mb-4 inline-block min-h-10 text-sm font-medium text-kd-green-deep">← {children}</a>;

function Summary({ cart }) {
  return (
    <section aria-label="Order summary" className="rounded-2xl border border-kd-line p-4">
      <ul className="divide-y divide-kd-line">
        {cart.lines.map((l) => (
          <li key={l.id} className="flex justify-between gap-3 py-2 text-sm">
            <span>{l.qty} × {l.name}</span><span className="font-medium">{tk(l.price * l.qty)}</span>
          </li>
        ))}
      </ul>
      <p className="mt-2 flex justify-between border-t border-kd-line pt-3 font-semibold"><span>Total</span><span className="text-kd-green-deep">{tk(cart.total)}</span></p>
    </section>
  );
}

// ---- Cart -----------------------------------------------------------------------------------
export function Cart({ cart }) {
  const btn = "grid h-9 w-9 place-items-center rounded-full bg-neutral-100 text-lg font-semibold hover:bg-neutral-200";
  if (cart.lines.length === 0) {
    return (
      <div className="py-16 text-center">
        <h1 className="mb-2 text-2xl font-semibold">Your order is empty</h1>
        <p className="mb-5 text-kd-mute">Pick something from the menu and it will show up here.</p>
        <a href="#/" className="inline-block rounded-full bg-kd-green-deep px-6 py-3 font-semibold text-white">Browse the menu</a>
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-2xl">
      <Back to="#/">Menu</Back>
      <h1 className="mb-4 text-2xl font-semibold">Your order</h1>
      <ul className="divide-y divide-kd-line">
        {cart.lines.map((l) => (
          <li key={l.id} className="flex items-center gap-3 py-3">
            <FoodImage food={l} className="h-16 w-16 shrink-0 rounded-xl" />
            <div className="min-w-0 flex-1">
              <p className="font-medium">{l.name}</p>
              <p className="text-sm font-semibold text-kd-green-deep">{tk(l.price)}</p>
              <button onClick={() => cart.remove(l.id)} className="min-h-8 text-xs font-semibold text-kd-red-deep">Remove</button>
            </div>
            <div className="flex items-center gap-2" role="group" aria-label={`${l.name} quantity`}>
              <button className={btn} onClick={() => cart.dec(l.id)} aria-label={`Remove one ${l.name}`}>−</button>
              <span className="min-w-5 text-center font-semibold">{l.qty}</span>
              <button className={btn} onClick={() => cart.inc(l.id)} aria-label={`Add one more ${l.name}`}>+</button>
            </div>
          </li>
        ))}
      </ul>
      <div className="mt-3 flex justify-between border-t border-kd-line pt-4 text-lg font-semibold"><span>Subtotal</span><span>{tk(cart.total)}</span></div>
      <a href="#/" className="my-4 block text-center text-sm font-medium text-kd-green-deep">Add more items</a>
      <a href="#/checkout" className={bigBtn}>Continue ({tk(cart.total)})</a>
    </div>
  );
}

// ---- Checkout: name and pickup date/time -----------------------------------------------------
export function Checkout({ cart, draft, setDraft }) {
  const [error, setError] = useState("");
  const today = new Date().toLocaleDateString("en-CA"); // yyyy-mm-dd, local time
  const set = (k) => (e) => setDraft({ ...draft, [k]: e.target.value });

  if (cart.lines.length === 0) return <Cart cart={cart} />;

  function next(e) {
    e.preventDefault();
    if (!draft.name.trim()) return setError("Enter your name so the counter can find your order.");
    if (new Date(`${draft.date}T${draft.time}`) < new Date()) return setError("Pick a pickup time that is still ahead of us.");
    location.hash = "#/payment";
  }

  return (
    <div className="mx-auto grid max-w-4xl gap-6 md:grid-cols-[1fr_20rem]">
      <div>
        <Back to="#/cart">Your order</Back>
        <h1 className="mb-4 text-2xl font-semibold">Pickup details</h1>
        <form onSubmit={next} className="space-y-4">
            <label className="block text-sm font-medium">Your name
              <input maxLength={50} className={`${field} mt-1 font-normal`} value={draft.name} onChange={set("name")} autoComplete="name" required />
            </label>
            <label className="block text-sm font-medium">Mobile number
              <input type="tel" minLength={6} maxLength={20} pattern="[+0-9 ()-]{6,20}" className={`${field} mt-1 font-normal`} value={draft.phone} onChange={set("phone")} autoComplete="tel" required />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-sm font-medium">Pickup date
                <input type="date" min={today} className={`${field} mt-1 font-normal`} value={draft.date} onChange={set("date")} required />
              </label>
              <label className="block text-sm font-medium">Pickup time
                <input type="time" className={`${field} mt-1 font-normal`} value={draft.time} onChange={set("time")} required />
              </label>
            </div>
            <Message tone="ok">Your pickup pillar will be assigned after payment and shown on your receipt.</Message>
            {error && <Message>{error}</Message>}
            <button className={bigBtn}>Continue to payment</button>
        </form>
      </div>
      <div className="md:pt-14"><Summary cart={cart} /></div>
    </div>
  );
}

// ---- Payment: the sandbox-hosted page collects the payment method ----------------------------
export function Payment({ cart, draft }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (cart.lines.length === 0) return <Cart cart={cart} />;

  async function pay() {
    if (busy) return; // stops double submits
    setBusy(true); setError("");
    try {
      const { orderId, gatewayUrl } = await api.startPayment({
        studentName: draft.name.trim(), pickupDate: draft.date, pickupTime: draft.time,
        phone: draft.phone.trim(), items: cart.lines.map((l) => ({ foodId: l.id, quantity: l.qty })),
      });
      rememberOrder(orderId);
      location.assign(gatewayUrl);
    } catch (e) { setError(e.message); setBusy(false); }
  }

  return (
    <div className="mx-auto grid max-w-4xl gap-6 md:grid-cols-[1fr_20rem]">
      <div>
        <Back to="#/checkout">Pickup details</Back>
        <h1 className="mb-4 text-2xl font-semibold">Payment</h1>
        <div className="mb-4">
          <Message tone="ok">You will pay on the SSLCOMMERZ sandbox-hosted page. Khabar Dabar never collects card details; your pickup pillar is assigned after payment is verified.</Message>
        </div>
        {error && <div className="mb-3"><Message>{error} <a href="#/cart" className="font-semibold underline">Edit order</a></Message></div>}
        <button onClick={pay} disabled={busy} className={bigBtn}>{busy ? "Opening secure checkout…" : `Continue to pay ${tk(cart.total)}`}</button>
      </div>
      <div className="md:pt-14"><Summary cart={cart} /></div>
    </div>
  );
}

// ---- Payment result: retain the cart unless the backend confirms payment ----------------------
export function PaymentResult({ id, result, cart }) {
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let live = true;
    let attempts = 0;
    const load = () => api.order(id).then((nextOrder) => {
      if (!live) return;
      setOrder(nextOrder);
      if (nextOrder.paymentStatus === "paid") {
        rememberOrder(nextOrder.id);
        cart.clear();
      }
    }).catch((e) => live && setError(e.message));
    load();
    const timer = setInterval(() => {
      attempts += 1;
      if (attempts >= 10) return clearInterval(timer);
      load();
    }, 3000);
    return () => { live = false; clearInterval(timer); };
  }, [id, result]);

  if (error) return <Message>{error}</Message>;
  if (!order) return <p className="py-10 text-center text-kd-mute">Checking payment status…</p>;
  if (order.paymentStatus === "paid") {
    return <div className="mx-auto max-w-xl space-y-4 text-center">
      <Message tone="ok">Payment verified. Your order is confirmed.</Message>
      <a href={`#/order/${order.id}`} className={bigBtn}>View your order and pickup token</a>
    </div>;
  }
  const message = result === "cancelled" ? "Payment was cancelled. Your cart is still saved."
    : result === "failed" ? "Payment was not completed. Your cart is still saved."
      : "Payment is still being verified. Your cart has been kept.";
  return <div className="mx-auto max-w-xl space-y-4 text-center">
    <Message>{message}</Message>
    <a href="#/payment" className={bigBtn}>Try payment again</a>
    <a href={`#/order/${order.id}`} className="block min-h-10 pt-2 text-sm font-semibold text-kd-green-deep">View payment status</a>
  </div>;
}

// ---- Order confirmation / details (status refreshes by itself) --------------------------------
export function OrderDetails({ id }) {
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let live = true;
    const load = () => api.order(id).then((o) => live && setOrder(o)).catch((e) => live && setError(e.message));
    load();
    const t = setInterval(load, 15000);
    return () => { live = false; clearInterval(t); };
  }, [id]);

  if (error) return <Message>{error}</Message>;
  if (!order) return <p className="py-10 text-center text-kd-mute">Loading order…</p>;
  const paymentComplete = order.paymentStatus === "paid" || order.paymentSimulated;
  return (
    <div className="mx-auto max-w-xl">
      <div className="mb-5 rounded-2xl bg-kd-green-tint p-5 text-center">
        <p className="text-sm text-kd-green-deep">Order #{order.orderNumber ?? order.id}</p>
        <h1 className="text-2xl font-semibold">{paymentComplete ? "Order confirmed" : "Payment pending"}</h1>
        <p className="mt-2"><StatusBadge status={order.status} /></p>
        {paymentComplete && order.pickupToken && (
          <div className="mt-4 rounded-xl bg-white p-3">
            <p className="text-xs text-kd-mute">Your pickup token</p>
            <p className="mt-1 text-2xl font-bold tracking-widest text-kd-green-deep">{order.pickupToken}</p>
          </div>
        )}
      </div>
      <dl className="mb-4 grid grid-cols-2 gap-3 rounded-2xl border border-kd-line p-4 text-sm">
        {paymentComplete && <div><dt className="text-kd-mute">Collect from</dt><dd className="font-semibold">{order.station}</dd></div>}
        <div><dt className="text-kd-mute">Pickup</dt><dd className="font-semibold">{prettyDate(order.pickupDate)}, {prettyTime(order.pickupTime)}</dd></div>
        <div><dt className="text-kd-mute">Name</dt><dd className="font-semibold">{order.studentName}</dd></div>
        {order.paymentMethod && <div><dt className="text-kd-mute">Payment</dt><dd className="font-semibold">{order.paymentMethod}{order.paymentSimulated ? " (demo)" : ""}</dd></div>}
      </dl>
      <ul className="divide-y divide-kd-line rounded-2xl border border-kd-line px-4">
        {order.items.map((i) => <li key={i.foodId} className="flex justify-between py-2 text-sm"><span>{i.quantity} × {i.name}</span><span>{tk(i.price * i.quantity)}</span></li>)}
        <li className="flex justify-between py-3 font-semibold"><span>Total</span><span className="text-kd-green-deep">{tk(order.totalAmount)}</span></li>
      </ul>
      {paymentComplete && <p className="mt-3 text-xs text-kd-mute">Show this pickup token to staff when your order is Ready.</p>}
      <div className="mt-5 flex gap-3">
        <a href="#/orders" className="flex min-h-11 flex-1 items-center justify-center rounded-full border border-kd-line font-semibold">Your orders</a>
        <a href="#/" className="flex min-h-11 flex-1 items-center justify-center rounded-full bg-kd-green-deep font-semibold text-white">Back to menu</a>
      </div>
    </div>
  );
}

// ---- Your orders (this device's orders) -------------------------------------------------------
export function MyOrders() {
  const [orders, setOrders] = useState(null);
  useEffect(() => {
    let live = true;
    const load = () => Promise.all(myOrderIds().map((id) => api.order(id).catch(() => null)))
      .then((list) => live && setOrders(list.filter(Boolean)));
    load();
    const t = setInterval(load, 15000);
    return () => { live = false; clearInterval(t); };
  }, []);

  if (!orders) return <p className="py-10 text-center text-kd-mute">Loading your orders…</p>;
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-4 text-2xl font-semibold">Your orders</h1>
      {orders.length === 0 && <p className="py-10 text-center text-kd-mute">You haven't placed an order yet. <a href="#/" className="font-semibold text-kd-green-deep">Browse the menu</a></p>}
      <ul className="space-y-3">
        {orders.map((o) => (
          <li key={o.id}>
            <a href={`#/order/${o.id}`} className="block rounded-2xl border border-kd-line p-4 hover:border-kd-green-deep">
              <div className="flex items-center justify-between"><span className="font-semibold">Order #{o.orderNumber ?? o.id}</span><StatusBadge status={o.status} /></div>
              <p className="mt-1 text-sm text-kd-mute">{o.items.map((i) => `${i.quantity} × ${i.name}`).join(", ")}</p>
              <p className="mt-1 flex items-center justify-between text-sm"><span>{prettyDate(o.pickupDate)}, {prettyTime(o.pickupTime)}</span><span className="font-semibold text-kd-green-deep">{tk(o.totalAmount)}</span></p>
              {o.pickupToken && <p className="mt-2 text-sm"><span className="text-kd-mute">Pickup token:</span> <span className="font-bold tracking-wider text-kd-green-deep">{o.pickupToken}</span></p>}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
