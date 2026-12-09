// This screen handles Khabar Dabar cart, checkout, payment, and order status views.
import { useEffect, useState } from "react";
import { api } from "../api";
import { myOrderIds, rememberOrder } from "../cart";
import { FoodImage, Message, StatusBadge, prettyDate, prettyTime, tk } from "./shared";

const bigBtn = "flex min-h-12 w-full items-center justify-center rounded-full bg-kd-green-deep px-6 font-semibold text-white hover:bg-[#066a35] disabled:opacity-60";
const field = "min-h-11 w-full rounded-xl border border-kd-line px-4";

function PageTrail({ items, backTo, backLabel }) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
      <nav aria-label="Breadcrumb">
        <ol className="flex flex-wrap items-center gap-2 text-sm">
          {items.map((item, index) => (
            <li key={`${item.href || item.label}-${index}`} className="flex items-center gap-2">
              {index > 0 && <span aria-hidden="true" className="text-kd-mute">/</span>}
              {item.href
                ? <a href={item.href} className="text-kd-green-deep hover:underline">{item.label}</a>
                : <span aria-current="page" className="font-medium text-kd-mute">{item.label}</span>}
            </li>
          ))}
        </ol>
      </nav>
      {backTo && <a href={backTo} className="min-h-9 pt-2 text-sm font-semibold text-kd-green-deep hover:underline">← Back to {backLabel}</a>}
    </div>
  );
}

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
      <PageTrail
        items={[{ label: "Khabar Dabar", href: "#/" }, { label: "Cart" }]}
        backTo="#/"
        backLabel="Menu"
      />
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
        <PageTrail
          items={[{ label: "Khabar Dabar", href: "#/" }, { label: "Cart", href: "#/cart" }, { label: "Checkout" }]}
          backTo="#/cart"
          backLabel="Cart"
        />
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
        <PageTrail
          items={[
            { label: "Khabar Dabar", href: "#/" },
            { label: "Cart", href: "#/cart" },
            { label: "Checkout", href: "#/checkout" },
            { label: "Payment" },
          ]}
          backTo="#/checkout"
          backLabel="Checkout"
        />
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

  const orderLabel = order?.orderNumber ? `Order #${order.orderNumber}` : "Order";
  const trail = [
    { label: "Khabar Dabar", href: "#/" },
    { label: "Your orders", href: "#/orders" },
    { label: orderLabel, href: `#/order/${id}` },
    { label: "Payment status" },
  ];

  if (error) {
    return <div className="mx-auto max-w-xl"><PageTrail items={trail} backTo="#/orders" backLabel="Your orders" /><Message>{error}</Message></div>;
  }
  if (!order) {
    return <div className="mx-auto max-w-xl"><PageTrail items={trail} backTo="#/orders" backLabel="Your orders" /><p className="py-10 text-center text-kd-mute">Checking payment status…</p></div>;
  }
  if (order.paymentStatus === "paid") {
    return <div className="mx-auto max-w-xl space-y-4 text-center">
      <PageTrail items={trail} backTo="#/orders" backLabel="Your orders" />
      <Message tone="ok">Payment verified. Your order is confirmed.</Message>
      <a href={`#/order/${order.id}`} className={bigBtn}>View your order and pickup token</a>
    </div>;
  }
  const message = result === "cancelled" ? "Payment was cancelled. Your cart is still saved."
    : result === "failed" ? "Payment was not completed. Your cart is still saved."
      : "Payment is still being verified. Your cart has been kept.";
  return <div className="mx-auto max-w-xl space-y-4 text-center">
    <PageTrail items={trail} backTo="#/orders" backLabel="Your orders" />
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

  const trail = [
    { label: "Khabar Dabar", href: "#/" },
    { label: "Your orders", href: "#/orders" },
    { label: order?.orderNumber ? `Order #${order.orderNumber}` : "Order" },
  ];

  if (error) {
    return <div className="mx-auto max-w-xl"><PageTrail items={trail} backTo="#/orders" backLabel="Your orders" /><Message>{error}</Message></div>;
  }
  if (!order) {
    return <div className="mx-auto max-w-xl"><PageTrail items={trail} backTo="#/orders" backLabel="Your orders" /><p className="py-10 text-center text-kd-mute">Loading order…</p></div>;
  }
  const paymentComplete = order.paymentStatus === "paid" || order.paymentSimulated;
  return (
    <div className="mx-auto max-w-xl">
      <PageTrail items={trail} backTo="#/orders" backLabel="Your orders" />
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
const orderFilters = ["All", "Pending Payment", "Confirmed", "Preparing", "Ready", "Completed"];

export function MyOrders({ cart }) {
  const [orders, setOrders] = useState(null);
  const [statusFilter, setStatusFilter] = useState("All");
  const [retryingOrderId, setRetryingOrderId] = useState("");
  const [retryPhone, setRetryPhone] = useState("");
  const [busyOrderId, setBusyOrderId] = useState("");
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    let live = true;
    const load = () => Promise.all([...new Set(myOrderIds())].map((id) => api.order(id).catch(() => null)))
      .then((list) => live && setOrders(list.filter(Boolean)));
    load();
    const t = setInterval(load, 15000);
    return () => { live = false; clearInterval(t); };
  }, []);

  if (!orders) return <p className="py-10 text-center text-kd-mute">Loading your orders…</p>;
  const visibleOrders = orders.filter((order) => statusFilter === "All" || order.status === statusFilter);

  async function completePayment(event, order) {
    event.preventDefault();
    setBusyOrderId(order.id);
    setFeedback(null);
    try {
      const { gatewayUrl } = await api.retryPayment(order.id, retryPhone);
      location.assign(gatewayUrl);
    } catch (error) {
      setFeedback({ orderId: order.id, message: error.message, tone: "error" });
      setBusyOrderId("");
    }
  }

  async function reorder(order) {
    setBusyOrderId(order.id);
    setFeedback(null);
    try {
      const foods = await api.foods();
      const foodsById = new Map(foods.map((food) => [food.id, food]));
      const lines = [];
      let skipped = 0;
      for (const item of order.items) {
        const food = foodsById.get(String(item.foodId));
        if (!food || !food.available) {
          skipped += 1;
        } else {
          lines.push({ ...food, qty: item.quantity });
        }
      }

      if (lines.length === 0) {
        setFeedback({ orderId: order.id, message: "None of these items are available on the current menu.", tone: "error" });
      } else {
        cart.addMany(lines);
        if (skipped > 0) {
          setFeedback({
            orderId: order.id,
            message: `${skipped} unavailable ${skipped === 1 ? "item was" : "items were"} skipped.`,
            tone: "ok",
            action: "reorder",
          });
        } else {
          location.hash = "#/cart";
        }
      }
    } catch (error) {
      setFeedback({ orderId: order.id, message: error.message, tone: "error" });
    } finally {
      setBusyOrderId("");
    }
  }

  async function copyToken(order) {
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard access is unavailable in this browser.");
      await navigator.clipboard.writeText(order.pickupToken);
      setFeedback({ orderId: order.id, message: "Pickup token copied.", tone: "ok" });
    } catch (error) {
      setFeedback({ orderId: order.id, message: error.message || "Couldn't copy the pickup token.", tone: "error" });
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <PageTrail items={[{ label: "Khabar Dabar", href: "#/" }, { label: "Your orders" }]} />
      <h1 className="mb-4 text-2xl font-semibold">Your orders</h1>
      {orders.length === 0 && <p className="py-10 text-center text-kd-mute">You haven't placed an order yet. <a href="#/" className="font-semibold text-kd-green-deep">Browse the menu</a></p>}
      {orders.length > 0 && (
        <nav aria-label="Filter orders by status" className="mb-4 flex gap-2 overflow-x-auto pb-2">
          {orderFilters.map((status) => {
            const count = status === "All" ? orders.length : orders.filter((order) => order.status === status).length;
            const active = statusFilter === status;
            return (
              <button
                key={status}
                type="button"
                aria-pressed={active}
                onClick={() => setStatusFilter(status)}
                className={`min-h-10 shrink-0 rounded-full border px-4 text-sm font-medium ${active ? "border-kd-green-deep bg-kd-green-deep text-white" : "border-kd-line text-kd-mute hover:bg-neutral-50"}`}
              >
                {status} <span className={active ? "text-white/80" : "text-kd-mute"}>{count}</span>
              </button>
            );
          })}
        </nav>
      )}
      {visibleOrders.length === 0 && orders.length > 0 && (
        <p className="py-8 text-center text-sm text-kd-mute">No orders with this status.</p>
      )}
      <ul className="space-y-3">
        {visibleOrders.map((o) => (
          <li key={o.id}>
            <details className="group rounded-2xl border border-kd-line hover:border-kd-green-deep">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4 [&::-webkit-details-marker]:hidden">
                <div className="min-w-0">
                  <p className="font-semibold">Order #{o.orderNumber ?? o.id}</p>
                  <span className="mt-1 inline-block rounded-full bg-neutral-100 px-2.5 py-0.5 text-xs font-medium text-kd-mute">
                    {o.items.length} {o.items.length === 1 ? "item" : "items"}
                  </span>
                  <p className="mt-1 text-sm text-kd-mute">{prettyDate(o.pickupDate)}, {prettyTime(o.pickupTime)}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <div className="flex flex-col items-end gap-1">
                    <StatusBadge status={o.status} />
                    <span className="text-base font-bold text-kd-green-deep">{tk(o.totalAmount)}</span>
                  </div>
                  <span aria-hidden="true" className="text-kd-mute transition-transform group-open:rotate-180">⌄</span>
                </div>
              </summary>
              <div className="border-t border-kd-line px-4 pb-4">
                <ul className="divide-y divide-kd-line">
                  {o.items.map((item, index) => (
                    <li key={`${item.foodId ?? item.name}-${index}`} className="flex justify-between gap-3 py-3 text-sm">
                      <span>
                        <span className="font-medium">{item.quantity} × {item.name}</span>
                        <span className="mt-1 block text-xs text-kd-mute">{tk(item.price)} each</span>
                      </span>
                      <span className="font-medium">{tk(item.price * item.quantity)}</span>
                    </li>
                  ))}
                  <li className="flex justify-between py-3 font-semibold">
                    <span>Total</span><span className="text-kd-green-deep">{tk(o.totalAmount)}</span>
                  </li>
                </ul>
                <dl className="grid gap-3 border-t border-kd-line pt-3 text-sm sm:grid-cols-2">
                  <div><dt className="text-kd-mute">Pickup</dt><dd className="font-medium">{prettyDate(o.pickupDate)}, {prettyTime(o.pickupTime)}</dd></div>
                  <div><dt className="text-kd-mute">Name</dt><dd className="font-medium">{o.studentName}</dd></div>
                  {o.station && <div><dt className="text-kd-mute">Collect from</dt><dd className="font-medium">{o.station}</dd></div>}
                  {o.paymentMethod && <div><dt className="text-kd-mute">Payment</dt><dd className="font-medium">{o.paymentMethod}{o.paymentSimulated ? " (demo)" : ""}</dd></div>}
                </dl>
                {o.pickupToken && (o.status === "Confirmed" || o.status === "Completed" || o.status === "Preparing" || o.status === "Ready") && (
                  <div className="mt-3 rounded-xl bg-kd-green-tint p-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-medium text-kd-green-deep">Pickup token</p>
                        <p className="mt-1 text-xl font-bold tracking-widest text-kd-green-deep">{o.pickupToken}</p>
                      </div>
                      <button type="button" onClick={() => copyToken(o)} className="min-h-9 rounded-full border border-kd-green-deep/30 bg-white px-4 text-sm font-semibold text-kd-green-deep hover:bg-kd-green-tint">
                        Copy token
                      </button>
                    </div>
                    {o.station && <p className="mt-2 text-sm"><span className="text-kd-mute">Collect from:</span> <span className="font-semibold">{o.station}</span></p>}
                  </div>
                )}
                {o.status === "Pending Payment" && o.paymentStatus !== "paid" && !o.paymentSimulated && (
                  retryingOrderId === o.id ? (
                    <form onSubmit={(event) => completePayment(event, o)} className="mt-4 rounded-xl border border-kd-line p-3">
                      <label className="block text-sm font-medium">
                        Mobile number for secure checkout
                        <input
                          type="tel"
                          minLength={6}
                          maxLength={20}
                          pattern="[+0-9 ()-]{6,20}"
                          required
                          autoComplete="tel"
                          value={retryPhone}
                          onChange={(event) => setRetryPhone(event.target.value)}
                          className="mt-1 min-h-11 w-full rounded-xl border border-kd-line px-4 font-normal"
                        />
                      </label>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button type="submit" disabled={busyOrderId === o.id} className="min-h-10 rounded-full bg-kd-green-deep px-5 text-sm font-semibold text-white disabled:opacity-60">
                          {busyOrderId === o.id ? "Opening secure checkout…" : "Continue to payment"}
                        </button>
                        <button type="button" onClick={() => setRetryingOrderId("")} className="min-h-10 rounded-full border border-kd-line px-4 text-sm font-semibold">
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <button type="button" onClick={() => { setRetryingOrderId(o.id); setFeedback(null); }} className="mt-4 min-h-10 rounded-full bg-kd-green-deep px-5 text-sm font-semibold text-white hover:bg-[#066a35]">
                      Complete Payment
                    </button>
                  )
                )}
                {feedback?.orderId === o.id && (
                  <div className="mt-3">
                    <Message tone={feedback.tone}>
                      {feedback.message}
                      {feedback.action === "reorder" && <a href="#/cart" className="ml-2 font-semibold underline">Review cart</a>}
                    </Message>
                  </div>
                )}
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                  <a href={`#/order/${o.id}`} className="inline-block min-h-10 pt-2 text-sm font-semibold text-kd-green-deep">Open full order details</a>
                  <button type="button" disabled={busyOrderId === o.id} onClick={() => reorder(o)} className="min-h-10 px-1 pt-2 text-sm font-semibold text-kd-mute underline hover:text-kd-green-deep disabled:opacity-60">
                    {busyOrderId === o.id ? "Please wait…" : "Reorder"}
                  </button>
                </div>
              </div>
            </details>
          </li>
        ))}
      </ul>
    </div>
  );
}
