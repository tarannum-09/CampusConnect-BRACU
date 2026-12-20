// Module 3: the four Chart.js charts - orders, revenue, top-selling items and rating trend.
import { Bar, Line } from "react-chartjs-2";
import { BarElement, CategoryScale, Chart, Legend, LinearScale, LineElement, PointElement, Tooltip } from "chart.js";
import { CHART_COLORS, ui } from "../constants";

Chart.register(CategoryScale, LinearScale, BarElement, PointElement, LineElement, Tooltip, Legend);

const MAIN_COLOR = CHART_COLORS.main;
const SECOND_COLOR = CHART_COLORS.second;
const options = { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } };
const countOptions = { ...options, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } }; // whole numbers only

// One chart inside a titled card with a fixed height.
function ChartCard({ title, empty, children }) {
  return (
    <div className={ui.card}>
      <h3 className="mb-2 font-semibold">{title}</h3>
      <div className="relative h-64">{empty ? <p className={ui.muted}>No data in this range.</p> : children}</div>
    </div>
  );
}

export default function AnalyticsCharts({ data }) {
  const periods = data.ordersByPeriod.map((row) => row.period);
  const ordersData = { labels: periods, datasets: [{ label: "Orders", data: data.ordersByPeriod.map((row) => row.orders), backgroundColor: MAIN_COLOR, borderRadius: 6 }] };
  const revenueData = { labels: periods, datasets: [{ label: "Revenue (৳)", data: data.ordersByPeriod.map((row) => row.revenue), backgroundColor: "#d99a7c", borderRadius: 6 }] };
  const topData = { labels: data.topItems.map((row) => row.name), datasets: [{ label: "Units sold", data: data.topItems.map((row) => row.quantity), backgroundColor: SECOND_COLOR, borderRadius: 6 }] };
  const ratingData = { labels: data.ratingTrend.map((row) => row.period), datasets: [{ label: "Average rating", data: data.ratingTrend.map((row) => row.averageRating), borderColor: SECOND_COLOR, tension: 0 }] };
  const by = data.groupBy === "month" ? "month" : "day";

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <ChartCard title={`Orders by ${by}`} empty={!periods.length}><Bar data={ordersData} options={countOptions} /></ChartCard>
      <ChartCard title={`Revenue from completed orders by ${by}`} empty={!periods.length}><Bar data={revenueData} options={options} /></ChartCard>
      <ChartCard title="Top-selling items (accepted, ready, completed)" empty={!data.topItems.length}><Bar data={topData} options={{ ...options, indexAxis: "y", scales: { x: { beginAtZero: true, ticks: { precision: 0 } } } }} /></ChartCard>
      <ChartCard title={`Average rating by ${by}`} empty={!data.ratingTrend.length}><Line data={ratingData} options={{ ...options, scales: { y: { min: 0, max: 5 } } }} /></ChartCard>
    </div>
  );
}
