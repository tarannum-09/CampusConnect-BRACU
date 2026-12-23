// Module 3: Business sales report for the CampusConnect admin page (/campus-admin?view=sales&section=business).
// Only admins can open it; the server checks this again (onlyAdmins).
import { useEffect, useState } from "react";
import { bzApi } from "../api";

const FILTERS = [
  { key: "", label: "All" },
  { key: "completed", label: "Completed" },
  { key: "accepted", label: "Accepted" },
  { key: "ready", label: "Ready" },
  { key: "pending", label: "Pending" },
  { key: "cancelled", label: "Cancelled" },
];

const BADGES = {
  completed: "bg-green-100 text-green-800",
  accepted: "bg-blue-50 text-blue-700",
  ready: "bg-amber-100 text-amber-900",
  pending: "bg-neutral-100 text-neutral-700",
  cancelled: "bg-red-50 text-red-700",
};

// Show money as "Tk 1,250", like the other admin pages.
function money(value) {
  return `Tk ${Number(value || 0).toLocaleString()}`;
}

export default function BusinessSalesReport() {
  const [summary, setSummary] = useState(null);
  const [orders, setOrders] = useState([]);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  // Load the summary and the order list for the chosen status.
  useEffect(() => {
    bzApi.adminSales(status)
      .then((result) => {
        setSummary(result.summary);
        setOrders(result.orders);
        setError("");
      })
      .catch((problem) => setError(problem.message));
  }, [status]);

  if (error) return <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>;
  if (!summary) return <p className="py-10 text-center text-kd-mute">Loading sales...</p>;

  const cards = [
    { title: "Revenue (completed)", value: money(summary.completedAmount), note: `${summary.completedCount} completed · ${summary.sellingBusinesses} shops`, style: "border-green-200 bg-green-50/70" },
    { title: "This month", value: money(summary.monthAmount), note: `Today ${money(summary.todayAmount)}`, style: "border-kd-line bg-white" },
    { title: "In progress", value: money(summary.inProgressAmount), note: `${summary.inProgressCount} accepted or ready`, style: "border-amber-200 bg-amber-50/70" },
    { title: "Pending / Cancelled", value: `${summary.pendingCount} / ${summary.cancelledCount}`, note: `Pending ${money(summary.pendingAmount)}`, style: "border-kd-line bg-white" },
  ];

  return (
    <div>
      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <div key={card.title} className={`rounded-2xl border p-4 ${card.style}`}>
            <p className="text-xs font-medium text-kd-mute">{card.title}</p>
            <p className="mt-1 text-xl font-bold">{card.value}</p>
            <p className="mt-1 text-xs text-kd-mute">{card.note}</p>
          </div>
        ))}
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        {FILTERS.map((filter) => (
          <button key={filter.key || "all"} type="button" onClick={() => setStatus(filter.key)}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold ${status === filter.key ? "border-kd-green-deep bg-kd-green-deep text-white" : "border-kd-line bg-white hover:bg-neutral-50"}`}>
            {filter.label}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto rounded-2xl border border-kd-line bg-white">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="bg-neutral-50 text-kd-mute">
            <tr>
              {["Order", "Business", "Buyer", "Items", "Status", "Amount", "Date"].map((head) => <th key={head} className="px-4 py-3 font-medium">{head}</th>)}
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order._id} className="border-t border-kd-line align-top">
                <td className="px-4 py-3 font-mono text-xs">{order.orderNumber}</td>
                <td className="px-4 py-3 font-medium">{order.business?.businessName || "—"}</td>
                <td className="px-4 py-3">{order.buyer?.name || "—"}</td>
                <td className="px-4 py-3 text-xs">{order.items.map((item) => `${item.productName} × ${item.quantity}`).join(", ")}</td>
                <td className="px-4 py-3"><span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${BADGES[order.status] || ""}`}>{order.status}</span></td>
                <td className="px-4 py-3 font-medium">{money(order.totalAmount)}</td>
                <td className="px-4 py-3 whitespace-nowrap">{new Date(order.createdAt).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {orders.length === 0 && <p className="py-10 text-center text-sm text-kd-mute">No orders for this filter.</p>}
      </div>
    </div>
  );
}
