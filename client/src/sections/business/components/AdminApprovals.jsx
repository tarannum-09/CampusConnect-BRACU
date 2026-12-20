// Module 1, feature 3: an admin approves or rejects (with a reason) new business profiles.
import { useEffect, useState } from "react";
import { bzApi } from "../api";
import { ui } from "../constants";
import { dateText } from "../utils";
import Picture from "./Picture";

export default function AdminApprovals({ showError, showNotice }) {
  const [businesses, setBusinesses] = useState([]);
  const [reasons, setReasons] = useState({}); // rejection reason typed for each business

  // Load businesses waiting for review.
  async function load() {
    try {
      const result = await bzApi.pendingBusinesses();
      setBusinesses(result.businesses);
    } catch (error) {
      showError(error.message);
    }
  }

  useEffect(() => {
    load();
  }, []);

  // Approve or reject one business and reload the queue.
  async function decide(business, approve) {
    try {
      const result = approve
        ? await bzApi.approveBusiness(business._id)
        : await bzApi.rejectBusiness(business._id, reasons[business._id] || "");
      showNotice(result.message);
      load();
    } catch (error) {
      showError(error.message);
    }
  }

  return (
    <div>
      <h2 className="mb-4 font-serif text-xl text-stone-900">Pending business approvals ({businesses.length})</h2>
      {businesses.length === 0 && <p className={ui.muted}>Nothing to review.</p>}
      <div className="grid gap-4 md:grid-cols-2">
        {businesses.map((business) => (
          <article key={business._id} className={ui.card}>
            <div className="flex gap-3">
              <Picture src={business.logo} alt={business.businessName} className="h-14 w-14 rounded-2xl object-cover" fallbackClass="h-14 w-14 rounded-2xl" />
              <div>
                <h3 className="font-bold">{business.businessName}</h3>
                <p className={ui.muted}>{business.category} · by {business.owner?.name || "unknown"} ({business.owner?.email})</p>
                <p className={ui.muted}>Submitted {dateText(business.createdAt)}</p>
              </div>
            </div>
            <p className="mt-2 text-sm">{business.description || "No description"}</p>
            <p className={`${ui.muted} mt-1`}>Contact: {business.contact?.phone} {business.contact?.email} · Hours: {business.operatingHours || "-"}</p>
            <input className={ui.input} placeholder="Reason (needed to reject)" value={reasons[business._id] || ""} onChange={(e) => setReasons({ ...reasons, [business._id]: e.target.value })} />
            <div className="mt-3 flex gap-2">
              <button type="button" className={ui.primary} onClick={() => decide(business, true)}>Approve</button>
              <button type="button" className={ui.danger} onClick={() => decide(business, false)}>Reject</button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
