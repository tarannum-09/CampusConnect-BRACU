// This screen summarizes paid Khabar Dabar sales for daily and monthly POS reporting.
import { useEffect, useState } from "react";
import { api } from "../api";
import { Message, tk } from "./shared";

function dateKey(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-CA");
}

function monthKey(value) {
  const key = dateKey(value);
  return key ? key.slice(0, 7) : "";
}

export default function AdminSales() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      try {
        setOrders(await api.orders());
        setError("");
      } catch (problem) {
        setError(problem.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const today = dateKey(new Date());
  const currentMonth = today.slice(0, 7);
  const dailyOrders = orders.filter((order) => dateKey(order.createdAt || order.pickupDate) === today);
  const monthlyOrders = orders.filter((order) => monthKey(order.createdAt || order.pickupDate) === currentMonth);
  const dailySales = dailyOrders.reduce((sum, order) => sum + Number(order.totalAmount || 0), 0);
  const monthlySales = monthlyOrders.reduce((sum, order) => sum + Number(order.totalAmount || 0), 0);

  const recentByDay = {};
  orders.forEach((order) => {
    const key = dateKey(order.createdAt || order.pickupDate);
    if (!key) return;
    if (!recentByDay[key]) recentByDay[key] = { sales: 0, orders: 0 };
    recentByDay[key].sales += Number(order.totalAmount || 0);
    recentByDay[key].orders += 1;
  });

  const days = Object.entries(recentByDay)
    .sort(([left], [right]) => right.localeCompare(left))
    .slice(0, 10);

  return (
    <div>
      <div className="mb-5">
        <h1 className="text-2xl font-semibold">POS sales</h1>
        <p className="text-sm text-kd-mute">Paid Khabar Dabar order totals.</p>
      </div>

      {error && <Message onRetry={() => window.location.reload()}>{error}</Message>}
      {loading && <p className="py-10 text-center text-kd-mute">Loading sales...</p>}
      {!loading && !error && (
        <>
          <div className="mb-6 grid gap-4 sm:grid-cols-3">
            <article className="rounded-2xl border border-kd-line bg-white p-5">
              <p className="text-sm text-kd-mute">Today's sales</p>
              <p className="mt-2 text-3xl font-bold text-kd-green-deep">{tk(dailySales)}</p>
              <p className="mt-1 text-xs text-kd-mute">{dailyOrders.length} paid orders</p>
            </article>
            <article className="rounded-2xl border border-kd-line bg-white p-5">
              <p className="text-sm text-kd-mute">This month's sales</p>
              <p className="mt-2 text-3xl font-bold text-kd-green-deep">{tk(monthlySales)}</p>
              <p className="mt-1 text-xs text-kd-mute">{monthlyOrders.length} paid orders</p>
            </article>
            <article className="rounded-2xl border border-kd-line bg-white p-5">
              <p className="text-sm text-kd-mute">All-time sales</p>
              <p className="mt-2 text-3xl font-bold text-kd-green-deep">
                {tk(orders.reduce((sum, order) => sum + Number(order.totalAmount || 0), 0))}
              </p>
              <p className="mt-1 text-xs text-kd-mute">{orders.length} paid orders</p>
            </article>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-kd-line">
            <table className="w-full text-left text-sm">
              <thead className="bg-neutral-50 text-kd-mute">
                <tr>
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 font-medium">Paid orders</th>
                  <th className="px-4 py-3 font-medium">Sales</th>
                </tr>
              </thead>
              <tbody>
                {days.map(([day, summary]) => (
                  <tr key={day} className="border-t border-kd-line">
                    <td className="px-4 py-3">{day}</td>
                    <td className="px-4 py-3">{summary.orders}</td>
                    <td className="px-4 py-3 font-semibold text-kd-green-deep">{tk(summary.sales)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {days.length === 0 && <p className="py-10 text-center text-kd-mute">No paid sales yet.</p>}
          </div>

          <section className="mt-8">
            <div className="mb-3">
              <h2 className="text-xl font-semibold">Paid order details</h2>
              <p className="text-sm text-kd-mute">All paid Khabar Dabar orders, including items, pickup details, and status.</p>
            </div>
            <div className="overflow-x-auto rounded-2xl border border-kd-line">
              <table className="w-full min-w-[880px] text-left text-sm">
                <thead className="bg-neutral-50 text-kd-mute">
                  <tr>
                    {["Order", "Date", "Student", "Items", "Pickup", "Pillar", "Total", "Payment", "Status"].map((heading) => (
                      <th key={heading} className="px-4 py-3 font-medium">{heading}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => (
                    <tr key={order.id || order._id || order.orderNumber} className="border-t border-kd-line align-top">
                      <td className="whitespace-nowrap px-4 py-3 font-semibold">#{order.orderNumber ?? order.id}</td>
                      <td className="whitespace-nowrap px-4 py-3">{dateKey(order.createdAt)}</td>
                      <td className="px-4 py-3">{order.studentName}</td>
                      <td className="px-4 py-3">
                        <ul className="space-y-1">
                          {(order.items || []).map((item) => (
                            <li key={item.foodId || item.name}>{item.quantity} × {item.name}</li>
                          ))}
                        </ul>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">{order.pickupDate} · {order.pickupTime}</td>
                      <td className="px-4 py-3">{order.station || "—"}</td>
                      <td className="whitespace-nowrap px-4 py-3 font-semibold text-kd-green-deep">{tk(order.totalAmount)}</td>
                      <td className="px-4 py-3">{order.paymentMethod || "—"}</td>
                      <td className="px-4 py-3">{order.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {orders.length === 0 && <p className="py-10 text-center text-kd-mute">No paid orders yet.</p>}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
