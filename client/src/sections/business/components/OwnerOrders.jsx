// Module 3, features 2 and 3 (owner side): orders to my businesses; move them through their statuses.
// Accepting takes stock; cancelling an accepted order gives the stock back (done on the server).
import { useEffect, useState } from "react";
import { bzApi } from "../api";
import { ORDER_REFRESH_MS, OWNER_ACTIONS, ui } from "../constants";
import OrderCard from "./OrderCard";

export default function OwnerOrders({ showError, showNotice }) {
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [busyId, setBusyId] = useState("");

  // Load orders received by my businesses.
  async function load() {
    try {
      const result = await bzApi.orders("received");
      setOrders(result.orders);
    } catch (error) {
      showError(error.message);
    }
  }

  // Load now, then every 15 seconds so new orders appear.
  useEffect(() => {
    load();
    const timer = setInterval(load, ORDER_REFRESH_MS);
    return () => clearInterval(timer);
  }, []);

  // Move one order to a new status.
  async function changeStatus(order, status) {
    if (status === "cancelled" && !window.confirm(`Cancel order ${order.orderNumber}?`)) return;
    setBusyId(order._id);
    try {
      const result = await bzApi.setOrderStatus(order._id, status);
      showNotice(result.message);
      load();
    } catch (error) {
      showError(error.message);
    } finally {
      setBusyId("");
    }
  }

  const shown = statusFilter ? orders.filter((order) => order.status === statusFilter) : orders;
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-serif text-xl text-stone-900">Orders to my businesses</h2>
        <div className="flex gap-2">
          <select className={`${ui.input} mt-0 w-40`} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter by status">
            <option value="">All statuses</option>
            {["pending", "accepted", "ready", "completed", "cancelled"].map((status) => <option key={status} value={status}>{status}</option>)}
          </select>
          <button type="button" className={ui.button} onClick={load}>Refresh</button>
        </div>
      </div>
      {shown.length === 0 && <p className={ui.muted}>No orders here.</p>}
      <div className="grid gap-4 md:grid-cols-2">
        {shown.map((order) => (
          <OrderCard key={order._id} order={order} showBuyer>
            <p className={ui.muted}>{order.business?.businessName}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {(OWNER_ACTIONS[order.status] || []).map((action) => (
                <button key={action.status} type="button" disabled={busyId === order._id}
                  className={action.status === "cancelled" ? ui.danger : ui.primary}
                  onClick={() => changeStatus(order, action.status)}>
                  {action.label}
                </button>
              ))}
            </div>
          </OrderCard>
        ))}
      </div>
    </div>
  );
}
