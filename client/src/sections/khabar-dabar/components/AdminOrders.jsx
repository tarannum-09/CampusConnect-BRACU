// This screen lets a Khabar Dabar admin view and update incoming KD orders.
import { useEffect, useState, useCallback } from "react";
import { api } from "../api";
import { Message, PinIcon, StatusBadge, prettyDate, prettyTime, tk } from "./shared";

const STATUSES = ["Confirmed", "Preparing", "Ready", "Completed"];
const NEXT = { Confirmed: ["Preparing", "Start preparing"], Preparing: ["Ready", "Mark ready"] };

function StatusControl({ order, onChange }) {
  const next = NEXT[order.status];
  return (
    <div className="flex flex-wrap items-center gap-2">
      {next && (
        <button onClick={() => onChange(order, next[0])} className="min-h-10 rounded-full bg-kd-green-deep px-4 text-sm font-semibold text-white hover:bg-[#066a35]">{next[1]}</button>
      )}
      <label className="text-xs text-kd-mute"><span className="sr-only">Change status of order {order.id}</span>
        <select value={order.status} onChange={(e) => onChange(order, e.target.value)} className="min-h-10 rounded-xl border border-kd-line px-2 text-sm text-kd-ink">
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </label>
    </div>
  );
}

// Staff types the student's pickup token; a valid token completes the order.
function PickupVerify({ order, onVerified }) {
  const [token, setToken] = useState("");

  if (order.status !== "Ready" || order.pickupVerified) return null;
  return (
    <form
      className="mt-2 flex flex-wrap items-center gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        onVerified(order, token);
      }}
    >
      <label className="text-xs text-kd-mute" htmlFor={`token-${order.id}`}>
        Pickup token
      </label>
      <input
        id={`token-${order.id}`}
        value={token}
        onChange={(event) => setToken(event.target.value)}
        placeholder="KD000001"
        className="min-h-10 rounded-xl border border-kd-line px-3 text-sm uppercase"
        required
      />
      <button className="min-h-10 rounded-full bg-kd-green-deep px-4 text-sm font-semibold text-white" type="submit">
        Verify & complete
      </button>
    </form>
  );
}

const Items = ({ order }) => <ul className="text-sm">{order.items.map((i) => <li key={i.foodId}>{i.quantity} × {i.name}</li>)}</ul>;

export default function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [stations, setStations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [station, setStation] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    try {
      const [nextOrders, nextStations] = await Promise.all([api.orders(), api.stations()]);
      setOrders(nextOrders);
      setStations(nextStations.map((station) => station.name));
      setError("");
    } catch (e) { setError(e.message); }
    setLoading(false);
  }, []);
  useEffect(() => { load(); const t = setInterval(load, 15000); return () => clearInterval(t); }, [load]);

  const rows = orders.filter((o) => (!status || o.status === status) && (!station || o.station === station));
  const count = (s) => orders.filter((o) => o.status === s).length;

  async function change(order, next) {
    if (next === order.status) return;
    try {
      await api.setOrderStatus(order.id, next);
      setNotice(`Order #${order.orderNumber ?? order.id} is now ${next}`);
      load();
    } catch (e) { setError(e.message); }
  }

  async function verify(order, token) {
    try {
      await api.verifyPickup(order.id, token);
      setNotice(`Pickup verified for order #${order.orderNumber ?? order.id}`);
      load();
    } catch (e) { setError(e.message); }
  }

  const chip = (active, onClick, label) => (
    <button onClick={onClick} aria-pressed={active}
      className={`min-h-10 shrink-0 rounded-full border px-4 text-sm ${active ? "border-kd-green-deep bg-kd-green-deep font-semibold text-white" : "border-kd-line hover:border-kd-green-deep"}`}>{label}</button>
  );

  return (
    <div>
      <div className="mb-5">
        <h1 className="text-2xl font-semibold">Incoming orders</h1>
        <p className="text-sm text-kd-mute">Soonest pickup first. Refreshes every 15 seconds.</p>
      </div>

      <div role="group" aria-label="Filter by status" className="mb-3 flex gap-2 overflow-x-auto pb-1">
        {chip(status === "", () => setStatus(""), `All ${orders.length}`)}
        {STATUSES.map((s) => chip(status === s, () => setStatus(s), `${s} ${count(s)}`))}
      </div>
      {stations.length > 1 && (
        <div role="group" aria-label="Filter by pillar" className="mb-4 flex gap-2 overflow-x-auto pb-1">
          {chip(station === "", () => setStation(""), "All pillars")}
          {stations.map((s) => chip(station === s, () => setStation(s), s))}
        </div>
      )}

      <div aria-live="polite">{notice && <div className="mb-3"><Message tone="ok">{notice}</Message></div>}</div>
      {error && <Message onRetry={load}>{error}</Message>}
      {loading && <p className="py-10 text-center text-kd-mute">Loading orders…</p>}
      {!loading && !error && rows.length === 0 && (
        <p className="rounded-2xl border border-dashed border-kd-line py-12 text-center text-kd-mute">
          {orders.length === 0 ? "No orders yet. New student orders will appear here." : "No orders match these filters."}
        </p>
      )}

      {rows.length > 0 && (
        <>
          <div className="hidden overflow-x-auto rounded-2xl border border-kd-line md:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-neutral-50 text-kd-mute"><tr>
                {["Order", "Items", "Pickup", "Pillar", "Total", "Status", "Update"].map((h) => <th key={h} scope="col" className="px-4 py-3 font-medium">{h}</th>)}
              </tr></thead>
              <tbody>
                {rows.map((o) => (
                  <tr key={o.id} className="border-t border-kd-line align-top">
                    <td className="px-4 py-3"><p className="font-semibold">#{o.orderNumber ?? o.id}</p><p className="text-xs text-kd-mute">{o.studentName}</p></td>
                    <td className="px-4 py-3"><Items order={o} /></td>
                    <td className="px-4 py-3 whitespace-nowrap">{prettyDate(o.pickupDate)}<br /><span className="font-semibold">{prettyTime(o.pickupTime)}</span></td>
                    <td className="px-4 py-3"><span className="flex items-center gap-1 whitespace-nowrap"><PinIcon />{o.station}</span></td>
                    <td className="px-4 py-3 font-semibold text-kd-green-deep">{tk(o.totalAmount)}</td>
                    <td className="px-4 py-3"><StatusBadge status={o.status} /></td>
                    <td className="px-4 py-3">
                      <StatusControl order={o} onChange={change} />
                      <PickupVerify order={o} onVerified={verify} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="space-y-3 md:hidden">
            {rows.map((o) => (
              <li key={o.id} className="rounded-2xl border border-kd-line p-4">
                <div className="mb-2 flex items-center justify-between"><p className="font-semibold">#{o.orderNumber ?? o.id} · {o.studentName}</p><StatusBadge status={o.status} /></div>
                <Items order={o} />
                <p className="mt-2 text-sm">{prettyDate(o.pickupDate)}, <span className="font-semibold">{prettyTime(o.pickupTime)}</span></p>
                <p className="flex items-center justify-between text-sm text-kd-mute"><span className="flex items-center gap-1"><PinIcon />{o.station}</span><span className="font-semibold text-kd-green-deep">{tk(o.totalAmount)}</span></p>
                <div className="mt-3 border-t border-kd-line pt-3">
                  <StatusControl order={o} onChange={change} />
                  <PickupVerify order={o} onVerified={verify} />
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
