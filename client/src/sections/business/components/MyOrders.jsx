// Module 3, feature 2 (buyer side): my orders with live status; review after Completed (Module 2).
import { useEffect, useState } from "react";
import { bzApi } from "../api";
import { ORDER_REFRESH_MS, ui } from "../constants";
import OrderCard from "./OrderCard";
import ReviewForm from "./ReviewForm";

export default function MyOrders({ showError, showNotice }) {
  const [orders, setOrders] = useState([]);
  const [reviewingId, setReviewingId] = useState("");

  // Load the orders I placed.
  async function load() {
    try {
      const result = await bzApi.orders("sent");
      setOrders(result.orders);
    } catch (error) {
      showError(error.message);
    }
  }

  // Load now, then every 15 seconds so the status stays live.
  useEffect(() => {
    load();
    const timer = setInterval(load, ORDER_REFRESH_MS);
    return () => clearInterval(timer);
  }, []);

  // After a review is sent, hide the form and reload.
  function reviewed(message) {
    setReviewingId("");
    showNotice(message);
    load();
  }

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="font-serif text-xl text-stone-900">My orders</h2>
        <button type="button" className={ui.button} onClick={load}>Refresh</button>
      </div>
      {orders.length === 0 && <p className={ui.muted}>You have not ordered anything yet.</p>}
      <div className="grid gap-4 md:grid-cols-2">
        {orders.map((order) => (
          <OrderCard key={order._id} order={order}>
            {order.status === "completed" && order.reviewed && <p className="mt-2 text-sm text-green-700">✓ You reviewed this order</p>}
            {order.status === "completed" && !order.reviewed && reviewingId !== order._id && (
              <button type="button" className={`${ui.primary} mt-3`} onClick={() => setReviewingId(order._id)}>Rate this order</button>
            )}
            {reviewingId === order._id && (
              <ReviewForm order={order} onDone={reviewed} onCancel={() => setReviewingId("")} showError={showError} />
            )}
          </OrderCard>
        ))}
      </div>
    </div>
  );
}
