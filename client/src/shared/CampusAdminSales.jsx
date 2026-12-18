import { useEffect, useState } from "react";
import { authApi } from "./authApi";

const sectionTitles = {
  study: "Study Section sales records",
  "mates-mobility": "Mates & Mobility sales records",
  business: "Business Section sales records",
};

function money(value) {
  return `Tk ${Number(value || 0).toLocaleString()}`;
}

function date(value) {
  return value ? new Date(value).toLocaleDateString() : "—";
}

export default function CampusAdminSales({ section }) {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setError("");

      try {
        let rows;
        if (section === "study") {
          const firstPage = await authApi.getStudyTopics({ type: "Paid", limit: 50, page: 1 });
          rows = firstPage.topics || [];
          for (let page = 2; page <= (firstPage.pages || 1); page += 1) {
            const result = await authApi.getStudyTopics({ type: "Paid", limit: 50, page });
            rows = rows.concat(result.topics || []);
          }
        } else if (section === "mates-mobility") {
          rows = await authApi.getMatesAdminPosts();
        } else if (section === "business") {
          const result = await authApi.getPublicProducts();
          rows = result.products || [];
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
  }, [section]);

  const title = sectionTitles[section];
  const isStudy = section === "study";
  const isMates = section === "mates-mobility";
  const note = isStudy
    ? "These are paid-help request budgets, not completed sales or revenue."
    : isMates
      ? "These are posted Mates & Mobility budgets, not completed transactions or revenue."
      : "These are available product listing prices from approved businesses, not completed orders or revenue.";

  if (!title) {
    return <p className="rounded-xl bg-red-50 p-4 text-red-700">Unknown sales section.</p>;
  }

  return (
    <section>
      <header className="mb-5">
        <h1 className="text-2xl font-bold">{title} records</h1>
        <p className="mt-1 text-sm text-kd-mute">{note}</p>
      </header>

      {error && (
        <div className="mb-4 rounded-xl bg-red-50 p-4 text-sm text-red-700" role="alert">
          {error}
          <button type="button" onClick={() => window.location.reload()} className="ml-3 font-semibold underline">
            Retry
          </button>
        </div>
      )}
      {loading && <p className="py-10 text-center text-kd-mute">Loading records...</p>}
      {!loading && !error && (
        <div className="overflow-x-auto rounded-2xl border border-kd-line bg-white">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead className="bg-neutral-50 text-kd-mute">
              {isStudy ? (
                <tr>
                  <th className="px-4 py-3 font-medium">Request</th>
                  <th className="px-4 py-3 font-medium">Course</th>
                  <th className="px-4 py-3 font-medium">Requester</th>
                  <th className="px-4 py-3 font-medium">Budget</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Posted</th>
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
                      <td className="px-4 py-3 font-medium">{record.title}</td>
                      <td className="px-4 py-3">{record.course || "—"}</td>
                      <td className="px-4 py-3">{record.author?.name || "Anonymous"}</td>
                      <td className="px-4 py-3">{money(record.budget)}</td>
                      <td className="px-4 py-3">{record.status}</td>
                      <td className="px-4 py-3">{date(record.createdAt)}</td>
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
            <p className="py-10 text-center text-sm text-kd-mute">No records found.</p>
          )}
        </div>
      )}
    </section>
  );
}
