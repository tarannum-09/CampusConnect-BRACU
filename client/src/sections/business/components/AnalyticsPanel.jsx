// Module 3: owner analytics with a business picker, date-range filter and day/month grouping.
import { useEffect, useState } from "react";
import { bzApi } from "../api";
import { ui } from "../constants";
import { dayString, money } from "../utils";
import AnalyticsCharts from "./AnalyticsCharts";

export default function AnalyticsPanel({ showError }) {
  const [businesses, setBusinesses] = useState([]);
  const [params, setParams] = useState({ businessId: "", from: dayString(29), to: dayString(0), groupBy: "day" });
  const [data, setData] = useState(null);

  // Load my approved businesses for the picker, and show the first one.
  async function loadBusinesses() {
    try {
      const result = await bzApi.myBusinesses();
      const approved = result.businesses.filter((business) => business.status === "approved");
      setBusinesses(approved);
      if (approved.length) loadAnalytics({ ...params, businessId: approved[0]._id });
    } catch (error) {
      showError(error.message);
    }
  }

  useEffect(() => {
    loadBusinesses();
  }, []);

  // Ask the server for chart data with the chosen filters.
  async function loadAnalytics(nextParams) {
    setParams(nextParams);
    try {
      setData(await bzApi.analytics(nextParams));
    } catch (error) {
      showError(error.message);
    }
  }

  // Change one filter in the form (charts update when "Apply" is pressed).
  function setField(name, value) {
    setParams({ ...params, [name]: value });
  }

  if (businesses.length === 0) return <p className={ui.muted}>Analytics appear once you have an approved business.</p>;
  return (
    <div>
      <form onSubmit={(event) => { event.preventDefault(); loadAnalytics(params); }} className={`${ui.card} mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5`}>
        <label className={ui.label}>Business
          <select className={ui.input} value={params.businessId} onChange={(e) => setField("businessId", e.target.value)}>
            {businesses.map((business) => <option key={business._id} value={business._id}>{business.businessName}</option>)}
          </select>
        </label>
        <label className={ui.label}>From
          <input className={ui.input} type="date" value={params.from} max={params.to} onChange={(e) => setField("from", e.target.value)} />
        </label>
        <label className={ui.label}>To
          <input className={ui.input} type="date" value={params.to} min={params.from} onChange={(e) => setField("to", e.target.value)} />
        </label>
        <label className={ui.label}>Group by
          <select className={ui.input} value={params.groupBy} onChange={(e) => setField("groupBy", e.target.value)}>
            <option value="day">Day</option>
            <option value="month">Month</option>
          </select>
        </label>
        <div className="flex items-end"><button className={ui.primary}>Apply</button></div>
      </form>
      {data && (
        <>
          <div className="mb-4 grid gap-3 sm:grid-cols-4">
            <div className={ui.card}><p className={ui.muted}>Orders</p><p className="text-2xl font-bold">{data.summary.totalOrders}</p></div>
            <div className={ui.card}><p className={ui.muted}>Completed</p><p className="text-2xl font-bold">{data.summary.completedOrders}</p></div>
            <div className={ui.card}><p className={ui.muted}>Revenue (completed)</p><p className="text-2xl font-bold">{money(data.summary.revenue)}</p></div>
            <div className={ui.card}><p className={ui.muted}>Average rating</p><p className="text-2xl font-bold">{Number(data.business.averageRating || 0).toFixed(1)} ★</p></div>
          </div>
          <AnalyticsCharts data={data} />
        </>
      )}
    </div>
  );
}
