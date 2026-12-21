// Module 3: one order with its items, place/time and live status. Extra buttons come in as children.
import { ui } from "../constants";
import { dateText, money } from "../utils";
import StatusBadge from "./StatusBadge";
import StatusSteps from "./StatusSteps";

export default function OrderCard({ order, showBuyer, children }) {
  return (
    <article className={ui.card}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong>{order.orderNumber}</strong>
        <StatusBadge status={order.status} />
      </div>
      <p className={ui.muted}>
        {showBuyer ? `Buyer: ${order.buyer?.name || order.buyer?.email || "customer"}` : order.business?.businessName} · placed {dateText(order.createdAt)}
      </p>
      <ul className="mt-2 text-sm">
        {order.items.map((item) => (
          <li key={item.product}>{item.productName} × {item.quantity} = {money(item.lineTotal)}</li>
        ))}
      </ul>
      <p className="mt-1 font-bold">{money(order.totalAmount)} · {order.paymentMethod === "cash_on_pickup" ? "Cash on pickup" : "Cash on delivery"}</p>
      <p className={ui.muted}>{order.fulfillment === "pickup" ? "Pickup at" : "Deliver to"} {order.preferredPlace} · {dateText(order.preferredDateTime)}</p>
      {order.note && <p className="text-sm italic text-stone-600">Note: {order.note}</p>}
      <StatusSteps status={order.status} />
      {children}
    </article>
  );
}
