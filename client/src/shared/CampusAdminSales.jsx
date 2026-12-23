import { useEffect, useState } from "react";
import { authApi } from "./authApi";
import BusinessSalesReport from "../sections/business/components/BusinessSalesReport";

const sectionTitles = {
  study: "Study Section sales",
  "mates-mobility": "Mates & Mobility records",
  business: "Business Section sales",
};

const emptyStudySummary = {
  heldCount: 0,
  heldAmount: 0,
  completedCount: 0,
  completedAmount: 0,
  commissionAmount: 0,
  helperAmount: 0,
  refundedCount: 0,
  refundedAmount: 0,
};

const studyFilters = [
  { key: "", label: "All" },
  { key: "held", label: "Transaction held" },
  { key: "completed", label: "Transaction completed" },
  { key: "refunded", label: "Refunded" },
];

const statusBadgeStyles = {
  funded: "bg-amber-100 text-amber-900",
  released: "bg-green-100 text-green-800",
  refunded: "bg-neutral-200 text-neutral-800",
  pending: "bg-blue-50 text-blue-700",
  failed: "bg-red-50 text-red-700",
  cancelled: "bg-red-50 text-red-700",
};

function money(value) {
  return `Tk ${Number(value || 0).toLocaleString()}`;
}

function date(value) {
  return value ? new Date(value).toLocaleDateString() : "—";
}

export default function CampusAdminSales({ section }) {
  const [records, setRecords] = useState([]);
  const [studySummary, setStudySummary] = useState(emptyStudySummary);
  const [studyFilter, setStudyFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setError("");

      try {
        if (section === "study") {
          const result = await authApi.getStudyAdminSales(studyFilter ? { status: studyFilter } : {});
          if (active) {
            setStudySummary(result.summary || emptyStudySummary);
            setRecords(result.transactions || []);
          }
          return;
        }
        let rows;
        if (section === "mates-mobility") {
          rows = await authApi.getMatesAdminPosts();
        } else if (section === "business") {
          return; // BusinessSalesReport loads its own data
        } else {
          throw new Error("Unknown sales section.");
        }
        if (active) setRecords(rows);
      } catch (problem) {
        if (active) setError(problem.message || "Could not load section records.");
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [section, studyFilter]);

  const title = sectionTitles[section];
  const isStudy = section === "study";
  const isMates = section === "mates-mobility";
  const note = isStudy
    ? "Live Study Section escrow transactions: Transaction held (funded in escrow) and Transaction completed (released to helper minus commission)."
    : isMates
      ? "These are posted Mates & Mobility requests and optional budgets (no sales or transactions)."
      : "Business Section orders. Revenue counts only Completed orders; Accepted and Ready are in progress.";

  if (!title) {
    return <p className="rounded-xl bg-red-50 p-4 text-red-700">Unknown sales section.</p>;
  }

  return (
    <section>
      <header className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{title}</h1>
          <p className="mt-1 text-sm text-kd-mute">{note}</p>
        </div>
        {isStudy && (
          <a href="/study#/disputes" className="rounded-full border border-kd-line bg-white px-4 py-2 text-xs font-semibold text-kd-ink hover:bg-neutral-50">
            Review Disputes &rarr;
          </a>
        )}
      </header>

      {isStudy && (
        <div className="mb-5 space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
              <p className="text-xs font-medium text-amber-900">Transaction held</p>
              <p className="mt-1 text-xl font-bold text-amber-950">{money(studySummary.heldAmount)}</p>
              <p className="mt-1 text-xs text-amber-900/80">{studySummary.heldCount} held in escrow</p>
            </div>
            <div className="rounded-2xl border border-green-200 bg-green-50/70 p-4">
              <p className="text-xs font-medium text-green-900">Transaction completed</p>
              <p className="mt-1 text-xl font-bold text-green-950">{money(studySummary.completedAmount)}</p>
              <p className="mt-1 text-xs text-green-900/80">{studySummary.completedCount} completed</p>
            </div>
            <div className="rounded-2xl border border-kd-line bg-white p-4">
              <p className="text-xs font-medium text-kd-mute">Platform commission</p>
              <p className="mt-1 text-xl font-bold">{money(studySummary.commissionAmount)}</p>
              <p className="mt-1 text-xs text-kd-mute">Helper payout {money(studySummary.helperAmount)}</p>
            </div>
            <div className="rounded-2xl border border-kd-line bg-white p-4">
              <p className="text-xs font-medium text-kd-mute">Refunded</p>
              <p className="mt-1 text-xl font-bold">{money(studySummary.refundedAmount)}</p>
              <p className="mt-1 text-xs text-kd-mute">{studySummary.refundedCount} refunded</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {studyFilters.map((filter) => (
              <button
                key={filter.key || "all"}
                type="button"
                onClick={() => setStudyFilter(filter.key)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
                  studyFilter === filter.key
                    ? "border-kd-green-deep bg-kd-green-deep text-white"
                    : "border-kd-line bg-white text-kd-ink hover:bg-neutral-50"
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {section === "business" && <BusinessSalesReport />}

      {section !== "business" && error && (
        <div className="mb-4 rounded-xl bg-red-50 p-4 text-sm text-red-700" role="alert">
          {error}
          <button type="button" onClick={() => window.location.reload()} className="ml-3 font-semibold underline">
            Retry
          </button>
        </div>
      )}
      {section !== "business" && loading && <p className="py-10 text-center text-kd-mute">Loading records...</p>}
      {section !== "business" && !loading && !error && (
        <div className="overflow-x-auto rounded-2xl border border-kd-line bg-white">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-neutral-50 text-kd-mute">
              {isStudy ? (
                <tr>
                  <th className="px-4 py-3 font-medium">Request</th>
                  <th className="px-4 py-3 font-medium">Seeker</th>
                  <th className="px-4 py-3 font-medium">Helper</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Amount</th>
                  <th className="px-4 py-3 font-medium">Commission</th>
                  <th className="px-4 py-3 font-medium">Helper payout</th>
                  <th className="px-4 py-3 font-medium">Transaction ID</th>
                  <th className="px-4 py-3 font-medium">Updated</th>
                </tr>
              ) : isMates ? (
                <tr>
                  <th className="px-4 py-3 font-medium">Request</th>
                  <th className="px-4 py-3 font-medium">Category</th>
                  <th className="px-4 py-3 font-medium">Posted by</th>
                  <th className="px-4 py-3 font-medium">Budget</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Event date</th>
                </tr>
              ) : (
                <tr>
                  <th className="px-4 py-3 font-medium">Product</th>
                  <th className="px-4 py-3 font-medium">Business</th>
                  <th className="px-4 py-3 font-medium">Category</th>
                  <th className="px-4 py-3 font-medium">Listing price</th>
                  <th className="px-4 py-3 font-medium">Stock</th>
                  <th className="px-4 py-3 font-medium">Listed</th>
                </tr>
              )}
            </thead>
            <tbody>
              {records.map((record) => (
                <tr key={record._id || record.id} className="border-t border-kd-line align-top">
                  {isStudy ? (
                    <>
                      <td className="px-4 py-3 font-medium">
                        {record.topic?.title || "Study request"}
                        {record.topic?.course && (
                          <span className="block text-xs font-normal text-kd-mute">{record.topic.course}</span>
                        )}
                      </td>
                      <td className="px-4 py-3">{record.seeker?.name || "—"}</td>
                      <td className="px-4 py-3">{record.helper?.name || "—"}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusBadgeStyles[record.paymentStatus] || "bg-neutral-100 text-neutral-700"}`}>
                          {record.statusLabel || record.paymentStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-medium">
                        {money(record.amount)}
                        {record.refundAmount > 0 && record.helperAmount > 0 && (
                          <span className="block text-xs font-normal text-kd-mute">Refund {money(record.refundAmount)}</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {record.paymentStatus === "released" || Number(record.commissionAmount || 0) > 0
                          ? money(record.commissionAmount)
                          : "—"}
                      </td>
                      <td className="px-4 py-3">
                        {record.paymentStatus === "released" || Number(record.helperAmount || 0) > 0
                          ? money(record.helperAmount)
                          : "—"}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-kd-mute">{record.tranId || "—"}</td>
                      <td className="px-4 py-3 whitespace-nowrap">{date(record.releasedAt || record.fundedAt || record.updatedAt || record.createdAt)}</td>
                    </>
                  ) : isMates ? (
                    <>
                      <td className="px-4 py-3 font-medium">{record.title}</td>
                      <td className="px-4 py-3">{record.category || "—"}</td>
                      <td className="px-4 py-3">{record.posterName || "—"}</td>
                      <td className="px-4 py-3">{money(record.budget)}</td>
                      <td className="px-4 py-3">{record.status}</td>
                      <td className="px-4 py-3">{date(record.eventDate)}</td>
                    </>
                  ) : (
                    <>
                      <td className="px-4 py-3 font-medium">{record.productName || record.name || "—"}</td>
                      <td className="px-4 py-3">{record.business?.businessName || record.business?.name || "—"}</td>
                      <td className="px-4 py-3">{record.category || "—"}</td>
                      <td className="px-4 py-3">{money(record.price)}</td>
                      <td className="px-4 py-3">{record.stock ?? record.stockQuantity ?? 0}</td>
                      <td className="px-4 py-3">{date(record.createdAt)}</td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
          {records.length === 0 && (
            <p className="py-10 text-center text-sm text-kd-mute">
              {isStudy ? "No Study escrow transactions found for this filter." : "No records found."}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
