import { useEffect, useState } from "react";
import { authApi, getAuth } from "./authApi";
import CampusAdminSales from "./CampusAdminSales";
import CampusModeration from "./CampusModeration";

const initialOverview = {
  orders: [],
  topics: [],
  topicTotal: 0,
  paidTopicTotal: 0,
  studySalesSummary: {
    heldCount: 0,
    heldAmount: 0,
    completedCount: 0,
    completedAmount: 0,
    commissionAmount: 0,
    helperAmount: 0,
    refundedCount: 0,
    refundedAmount: 0,
  },
  businessSalesSummary: null,
  matesPosts: [],
  products: [],
  reports: [],
};

function money(value) {
  return `Tk ${Number(value || 0).toLocaleString()}`;
}

function dateKey(value) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString("en-CA");
}

function dateLabel(value) {
  if (!value) return "Date unavailable";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date unavailable" : date.toLocaleString();
}

function orderTotal(orders, predicate) {
  return orders.filter(predicate).reduce((sum, order) => sum + Number(order.totalAmount || 0), 0);
}

export default function CampusAdmin() {
  const search = new URLSearchParams(window.location.search);
  const view = search.get("view");
  const salesSection = search.get("section");
  const [overview, setOverview] = useState(initialOverview);
  const [admins, setAdmins] = useState([]);
  const [businesses, setBusinesses] = useState([]);
  const [businessReasons, setBusinessReasons] = useState({});
  const [errors, setErrors] = useState([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [complaintCount, setComplaintCount] = useState(0);
  const [complaintError, setComplaintError] = useState("");
  const [noticeDismissed, setNoticeDismissed] = useState(false);

  async function loadComplaintCount() {
    try {
      const reports = await authApi.getMatesReports();
      setComplaintCount(reports.filter((report) => report.status === "Pending").length);
      setComplaintError("");
    } catch (error) {
      setComplaintError(error.message || "Could not check pending complaints.");
    }
  }

  async function load() {
    setLoading(true);
    setErrors([]);
    const results = await Promise.allSettled([
      authApi.getKdOrders(),
      authApi.getStudyTopics({ page: 1, limit: 10, sort: "newest" }),
      authApi.getStudyTopics({ page: 1, limit: 1, type: "Paid" }),
      authApi.getMatesAdminPosts(),
      authApi.getPublicProducts(),
      authApi.getMatesReports(),
      authApi.pendingAdmins(),
      authApi.pendingBusinesses(),
      authApi.getStudyAdminSales(),
      authApi.getBusinessAdminSales(),
    ]);

    const nextErrors = [];
    const read = (index, label) => {
      const result = results[index];
      if (result.status === "fulfilled") return result.value;
      nextErrors.push(`${label}: ${result.reason?.message || "Could not load."}`);
      return null;
    };

    const orders = read(0, "Khabar Dabar");
    const study = read(1, "Study requests");
    const paidStudy = read(2, "Study paid requests");
    const matesPosts = read(3, "Mates requests");
    const products = read(4, "Business products");
    const reports = read(5, "Mates complaints");
    const pendingAdmins = read(6, "Section admin requests");
    const pendingBusinesses = read(7, "Business approvals");
    const studySales = read(8, "Study sales");
    const businessSales = read(9, "Business sales");

    setOverview((current) => ({
      ...current,
      ...(orders ? { orders } : {}),
      ...(study ? { topics: study.topics || [], topicTotal: study.total || 0 } : {}),
      ...(paidStudy ? { paidTopicTotal: paidStudy.total || 0 } : {}),
      ...(studySales?.summary ? { studySalesSummary: studySales.summary } : {}),
      ...(businessSales?.summary ? { businessSalesSummary: businessSales.summary } : {}),
      ...(matesPosts ? { matesPosts } : {}),
      ...(products ? { products: products.products || [] } : {}),
      ...(reports ? { reports } : {}),
    }));
    if (pendingAdmins) setAdmins(pendingAdmins.admins || []);
    if (pendingBusinesses) setBusinesses(pendingBusinesses.businesses || []);
    setErrors(nextErrors);
    setLoading(false);
    await loadComplaintCount();
  }

  useEffect(() => {
    if (view === "sales" || view === "moderation") return undefined;
    load();
    const interval = window.setInterval(loadComplaintCount, 30000);
    return () => window.clearInterval(interval);
  }, [view]);

  useEffect(() => {
    setNoticeDismissed(false);
  }, [complaintCount]);

  async function changeAdmin(id, action) {
    setErrors([]);
    setMessage("");
    try {
      const result = action === "approve"
        ? await authApi.approveAdmin(id)
        : await authApi.rejectAdmin(id);
      setMessage(result.message || "Section admin request updated.");
      await load();
    } catch (error) {
      setErrors([error.message || "Could not update section admin request."]);
    }
  }

  async function changeBusiness(id, action) {
    setErrors([]);
    setMessage("");
    const reason = (businessReasons[id] || "").trim();
    if (action === "reject" && !reason) {
      setErrors(["Write a reason before rejecting this business."]);
      return;
    }
    try {
      const result = action === "approve"
        ? await authApi.approveBusiness(id)
        : await authApi.rejectBusiness(id, reason);
      setMessage(result.message || "Business approval updated.");
      setBusinessReasons((current) => ({ ...current, [id]: "" }));
      await load();
    } catch (error) {
      setErrors([error.message || "Could not update business approval."]);
    }
  }

  const auth = getAuth();
  const isCampusAdmin = auth.user?.role === "campus_admin";
  const isStudyAdmin = auth.user?.role === "admin" && auth.user?.section === "study";
  const canViewStudySales = view === "sales" && salesSection === "study" && (isCampusAdmin || isStudyAdmin);
  const isBusinessAdmin = auth.user?.role === "admin" && auth.user?.section === "business";
  const canViewBusinessSales = view === "sales" && salesSection === "business" && isBusinessAdmin;

  if (!auth.user || (!isCampusAdmin && !canViewStudySales && !canViewBusinessSales)) {
    return (
      <main className="mx-auto max-w-md px-4 py-10">
        <p className="rounded-2xl bg-red-50 p-4 text-red-700">CampusConnect admin login required.</p>
      </main>
    );
  }

  if (view === "sales") {
    return (
      <main className="mx-auto min-h-screen max-w-6xl px-4 py-8">
        <CampusAdminSales section={salesSection} />
      </main>
    );
  }

  if (view === "moderation") {
    return (
      <main className="mx-auto min-h-screen max-w-6xl px-4 py-8">
        <header className="mb-6">
          <h1 className="text-2xl font-bold">Moderation</h1>
          <p className="mt-1 text-sm text-kd-mute">Review Mates safety reports and resolve complaints.</p>
        </header>
        <CampusModeration />
      </main>
    );
  }

  const today = dateKey(new Date());
  const month = today.slice(0, 7);
  const todaySales = orderTotal(overview.orders, (order) => dateKey(order.createdAt || order.pickupDate) === today);
  const monthSales = orderTotal(overview.orders, (order) => dateKey(order.createdAt || order.pickupDate).startsWith(month));
  const allSales = orderTotal(overview.orders, () => true);
  const recentRequests = [
    ...overview.orders.map((order) => ({
      id: `kd-${order.id || order._id}`,
      kind: "Khabar Dabar order",
      title: `Order #${order.orderNumber ?? order.id}`,
      detail: `${order.studentName || "Student"} · ${order.status}`,
      date: order.createdAt,
      href: "/khabar-dabar#/sales",
    })),
    ...overview.topics.map((topic) => ({
      id: `study-${topic._id}`,
      kind: "Study help request",
      title: topic.title,
      detail: `${topic.course || "Study"} · ${topic.status}`,
      date: topic.createdAt,
      href: `/study#/topics/${topic._id}`,
    })),
    ...overview.matesPosts.map((post) => ({
      id: `mates-${post._id}`,
      kind: "Mates & Mobility request",
      title: post.title,
      detail: `${post.category || "Request"} · ${post.status}`,
      date: post.createdAt,
      href: "/mates-mobility?tab=browse",
    })),
  ].sort((left, right) => new Date(right.date || 0) - new Date(left.date || 0)).slice(0, 8);

  const requestCounts = [
    { label: "KD orders", count: overview.orders.length, href: "/khabar-dabar#/sales" },
    { label: "Study help requests", count: overview.topicTotal, href: "/study#/" },
    { label: "Mates requests", count: overview.matesPosts.length, href: "/mates-mobility?tab=browse" },
    { label: "Section admin requests", count: admins.length, href: "#section-admin-approvals" },
    { label: "Business approvals", count: businesses.length, href: "#business-approvals" },
  ];

  return (
    <main className="mx-auto min-h-screen max-w-6xl px-4 py-8">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">CampusConnect Admin Dashboard</h1>
          <p className="mt-1 text-sm text-kd-mute">Section sales, request activity, and pending approvals.</p>
        </div>
        <button type="button" onClick={load} disabled={loading} className="rounded-lg border border-kd-line px-4 py-2 font-medium hover:bg-neutral-50 disabled:opacity-50">
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </header>

      {complaintCount > 0 && !noticeDismissed && (
        <aside className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4" role="status">
          <p className="font-semibold text-amber-950">
            {complaintCount} open complaint{complaintCount === 1 ? "" : "s"} need review.
          </p>
          <div className="flex items-center gap-3">
            <a href="/campus-admin?view=moderation" className="rounded-full bg-amber-900 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-800">
              Open Moderation
            </a>
            <button type="button" onClick={() => setNoticeDismissed(true)} className="text-sm font-medium text-amber-950 underline">
              Dismiss
            </button>
          </div>
        </aside>
      )}
      {complaintError && <p className="mb-4 text-xs text-amber-800">{complaintError}</p>}

      {errors.map((error, index) => (
        <p key={`${index}-${error}`} role="alert" className="mb-3 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>
      ))}
      {message && <p role="status" className="mb-3 rounded-xl bg-green-50 p-3 text-sm text-green-800">{message}</p>}

      <section className="mb-9">
        <div className="mb-3">
          <h2 className="text-xl font-bold">Section sales</h2>
          <p className="text-sm text-kd-mute">Khabar Dabar tracks paid orders; Study tracks escrow transactions held and completed; Business tracks completed orders. Mates &amp; Mobility figures are records, not revenue.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <a href="/khabar-dabar#/sales" className="rounded-2xl border border-kd-line bg-white p-4 hover:shadow-sm">
            <h3 className="font-semibold">Khabar Dabar</h3>
            <p className="mt-2 text-lg font-bold text-kd-green-deep">{money(allSales)}</p>
            <p className="mt-1 text-xs text-kd-mute">Today {money(todaySales)} · Month {money(monthSales)}</p>
            <p className="mt-1 text-xs text-kd-mute">{overview.orders.length} paid orders</p>
          </a>
          <a href="/campus-admin?view=sales&section=study" className="rounded-2xl border border-kd-line bg-white p-4 hover:shadow-sm">
            <h3 className="font-semibold">Study</h3>
            <p className="mt-2 text-lg font-bold text-kd-green-deep">{money(overview.studySalesSummary.completedAmount)}</p>
            <p className="mt-1 text-xs text-kd-mute">Transaction completed ({overview.studySalesSummary.completedCount})</p>
            <p className="mt-1 text-xs font-medium text-amber-800">Transaction held {money(overview.studySalesSummary.heldAmount)} ({overview.studySalesSummary.heldCount})</p>
            <p className="mt-1 text-xs text-kd-mute">Commission {money(overview.studySalesSummary.commissionAmount)} · {overview.paidTopicTotal} paid requests</p>
          </a>
          <a href="/campus-admin?view=sales&section=mates-mobility" className="rounded-2xl border border-kd-line bg-white p-4 hover:shadow-sm">
            <h3 className="font-semibold">Mates &amp; Mobility</h3>
            <p className="mt-2 text-lg font-bold">Mates &amp; Mobility records</p>
            <p className="mt-1 text-xs text-kd-mute">{overview.matesPosts.length} posted mate requests (no sales).</p>
          </a>
          <a href="/campus-admin?view=sales&section=business" className="rounded-2xl border border-kd-line bg-white p-4 hover:shadow-sm">
            <h3 className="font-semibold">Business</h3>
            {overview.businessSalesSummary ? (
              <>
                <p className="mt-2 text-lg font-bold text-kd-green-deep">{money(overview.businessSalesSummary.completedAmount)}</p>
                <p className="mt-1 text-xs text-kd-mute">Today {money(overview.businessSalesSummary.todayAmount)} · Month {money(overview.businessSalesSummary.monthAmount)}</p>
                <p className="mt-1 text-xs font-medium text-amber-800">In progress {money(overview.businessSalesSummary.inProgressAmount)} ({overview.businessSalesSummary.inProgressCount})</p>
                <p className="mt-1 text-xs text-kd-mute">{overview.businessSalesSummary.completedCount} completed orders · {overview.products.length} listings</p>
              </>
            ) : (
              <p className="mt-2 text-sm text-kd-mute">{overview.products.length} available listings</p>
            )}
          </a>
        </div>
      </section>

      <section id="section-admin-approvals" className="mb-9">
        <h2 className="mb-3 text-xl font-bold">Request activity</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {requestCounts.map((item) => (
            <a key={item.label} href={item.href} className="rounded-xl border border-kd-line bg-white p-4 hover:border-kd-green-deep">
              <p className="text-sm text-kd-mute">{item.label}</p>
              <p className="mt-1 text-2xl font-bold">{item.count.toLocaleString()}</p>
            </a>
          ))}
        </div>
        <div className="mt-4 overflow-x-auto rounded-2xl border border-kd-line bg-white">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-neutral-50 text-kd-mute">
              <tr>
                <th className="px-4 py-3 font-medium">Request</th>
                <th className="px-4 py-3 font-medium">Section</th>
                <th className="px-4 py-3 font-medium">Details</th>
                <th className="px-4 py-3 font-medium">Updated</th>
                <th className="px-4 py-3 font-medium">Open</th>
              </tr>
            </thead>
            <tbody>
              {recentRequests.map((item) => (
                <tr key={item.id} className="border-t border-kd-line">
                  <td className="px-4 py-3 font-medium">{item.title}</td>
                  <td className="px-4 py-3">{item.kind}</td>
                  <td className="px-4 py-3">{item.detail}</td>
                  <td className="whitespace-nowrap px-4 py-3">{dateLabel(item.date)}</td>
                  <td className="px-4 py-3"><a className="font-semibold text-kd-green-deep hover:underline" href={item.href}>Open</a></td>
                </tr>
              ))}
            </tbody>
          </table>
          {recentRequests.length === 0 && <p className="py-8 text-center text-sm text-kd-mute">{loading ? "Loading requests..." : "No requests found."}</p>}
        </div>
      </section>

      <section className="mb-9">
        <h2 className="mb-3 text-xl font-bold">Pending section admin approvals ({admins.length})</h2>
        {admins.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-kd-line p-6 text-center text-sm text-kd-mute">No pending section admin requests.</p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {admins.map((admin) => {
              const id = admin._id || admin.id;
              return (
                <article key={id} className="rounded-2xl border border-kd-line bg-white p-4">
                  <h3 className="font-semibold">{admin.name}</h3>
                  <p className="mt-1 text-sm text-kd-mute">{admin.email} · {admin.section}</p>
                  <div className="mt-3 flex gap-2">
                    <button type="button" onClick={() => changeAdmin(id, "approve")} className="rounded-full bg-green-700 px-4 py-2 text-sm font-semibold text-white">Approve</button>
                    <button type="button" onClick={() => changeAdmin(id, "reject")} className="rounded-full border border-red-300 px-4 py-2 text-sm font-semibold text-red-700">Reject</button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section id="business-approvals">
        <h2 className="mb-3 text-xl font-bold">Pending business approvals ({businesses.length})</h2>
        {businesses.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-kd-line p-6 text-center text-sm text-kd-mute">No pending business approvals.</p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {businesses.map((business) => {
              const id = business._id || business.id;
              return (
                <article key={id} className="rounded-2xl border border-kd-line bg-white p-4">
                  <h3 className="font-semibold">{business.name}</h3>
                  <p className="mt-1 text-sm text-kd-mute">{business.category} · {business.email || business.phone || "No contact details"}</p>
                  {business.description && <p className="mt-2 text-sm">{business.description}</p>}
                  <input
                    type="text"
                    value={businessReasons[id] || ""}
                    onChange={(event) => setBusinessReasons((current) => ({ ...current, [id]: event.target.value }))}
                    placeholder="Reason (required to reject)"
                    aria-label={`Rejection reason for ${business.name}`}
                    className="mt-3 w-full rounded-xl border border-kd-line px-3 py-2 text-sm"
                  />
                  <div className="mt-3 flex gap-2">
                    <button type="button" onClick={() => changeBusiness(id, "approve")} className="rounded-full bg-green-700 px-4 py-2 text-sm font-semibold text-white">Approve</button>
                    <button type="button" onClick={() => changeBusiness(id, "reject")} className="rounded-full border border-red-300 px-4 py-2 text-sm font-semibold text-red-700">Reject</button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
