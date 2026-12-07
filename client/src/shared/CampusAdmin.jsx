import { useEffect, useState } from "react";
import { authApi, clearAuth, getAuth } from "./authApi";

export default function CampusAdmin() {
  const [admins, setAdmins] = useState([]);
  const [businesses, setBusinesses] = useState([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);

  // Load pending section admins and businesses
  async function load() {
    setLoading(true);
    setError("");

    try {
      const adminData = await authApi.pendingAdmins();
      setAdmins(adminData.admins || []);

      const businessData = await authApi.pendingBusinesses();
      setBusinesses(businessData.businesses || []);
    } catch (e) {
      setError(e.message || "Failed to load pending requests");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  // Approve or reject section admin
  async function changeAdmin(id, action) {
    try {
      setError("");
      setMessage("");

      const data =
        action === "approve"
          ? await authApi.approveAdmin(id)
          : await authApi.rejectAdmin(id);

      setMessage(data.message || "Admin request updated successfully");
      await load();
    } catch (e) {
      setError(e.message);
    }
  }

  // Approve or reject business
  async function changeBusiness(id, action) {
    try {
      setError("");
      setMessage("");

      const data =
        action === "approve"
          ? await authApi.approveBusiness(id)
          : await authApi.rejectBusiness(id);

      setMessage(data.message || "Business request updated successfully");
      await load();
    } catch (e) {
      setError(e.message);
    }
  }

  // Verify campus admin
  const auth = getAuth();

  if (!auth.user || auth.user.role !== "campus_admin") {
    return (
      <main className="mx-auto max-w-md px-4 py-10">
        <p className="rounded-2xl bg-red-50 p-4 text-red-700">
          CampusConnect admin login required.
        </p>
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-screen max-w-5xl px-4 py-8">

      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">
          CampusConnect Admin
        </h1>

        <button
          className="min-h-10 rounded-full border px-4"
          onClick={() => {
            clearAuth();
            window.location.assign("/login");
          }}
        >
          Logout
        </button>
      </div>

      {/* Messages */}
      {error && (
        <p className="mb-3 rounded-xl bg-red-50 p-3 text-red-700">
          {error}
        </p>
      )}

      {message && (
        <p className="mb-3 rounded-xl bg-green-50 p-3 text-green-700">
          {message}
        </p>
      )}

      {/* Refresh */}
      <div className="mb-6 flex justify-end">
        <button
          onClick={load}
          disabled={loading}
          className="rounded-lg border px-4 py-2 font-medium hover:bg-gray-100 disabled:opacity-50"
        >
          {loading ? "Loading..." : "Refresh"}
        </button>
      </div>

      {/* SECTION ADMIN APPROVAL */}
      <section className="mb-10">

        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-bold">
            Pending Section Admins ({admins.length})
          </h2>
        </div>

        {admins.length === 0 ? (
          <div className="rounded-2xl border border-dashed p-8 text-center text-gray-500">
            No pending section admins.
          </div>
        ) : (
          <div className="space-y-4">
            {admins.map((admin) => (
              <div
                key={admin._id || admin.id}
                className="rounded-2xl border p-4 shadow-sm"
              >
                <p className="font-semibold text-lg">
                  {admin.name}
                </p>

                <p className="mt-1 text-sm text-gray-600">
                  {admin.email}
                </p>

                <p className="text-sm text-gray-600">
                  Section: {admin.section}
                </p>

                <div className="mt-4 flex flex-wrap gap-2">

                  <button
                    onClick={() =>
                      changeAdmin(
                        admin._id || admin.id,
                        "approve"
                      )
                    }
                    className="min-h-10 rounded-full bg-green-700 px-5 font-semibold text-white hover:bg-green-800"
                  >
                    Approve
                  </button>

                  <button
                    onClick={() =>
                      changeAdmin(
                        admin._id || admin.id,
                        "reject"
                      )
                    }
                    className="min-h-10 rounded-full border border-red-300 px-5 font-semibold text-red-700 hover:bg-red-50"
                  >
                    Reject
                  </button>

                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* BUSINESS APPROVAL */}
      <section className="mb-10">

        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-bold">
            Pending Business Approvals ({businesses.length})
          </h2>
        </div>

        {businesses.length === 0 ? (
          <div className="rounded-2xl border border-dashed p-8 text-center text-gray-500">
            No pending business approvals.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">

            {businesses.map((business) => (
              <div
                key={business._id || business.id}
                className="rounded-2xl border p-5 shadow-sm"
              >

                <div className="mb-3 flex items-start justify-between gap-2">

                  <h3 className="text-lg font-bold">
                    {business.name}
                  </h3>

                  <span className="rounded-full bg-yellow-100 px-3 py-1 text-xs font-semibold text-yellow-800">
                    Pending
                  </span>

                </div>

                <p className="mb-2 text-sm font-medium text-purple-700">
                  {business.category}
                </p>

                <p className="mb-3 text-sm text-gray-600">
                  {business.description}
                </p>

                <div className="space-y-1 text-sm text-gray-600">

                  {business.phone && (
                    <p>Phone: {business.phone}</p>
                  )}

                  {business.email && (
                    <p>Email: {business.email}</p>
                  )}

                  {business.address && (
                    <p>Address: {business.address}</p>
                  )}

                  {business.website && (
                    <p>
                      Website: {business.website}
                    </p>
                  )}

                </div>

                <div className="mt-5 flex flex-wrap gap-2">

                  <button
                    onClick={() =>
                      changeBusiness(
                        business._id || business.id,
                        "approve"
                      )
                    }
                    className="min-h-10 flex-1 rounded-full bg-green-700 px-4 font-semibold text-white hover:bg-green-800"
                  >
                    Approve
                  </button>

                  <button
                    onClick={() =>
                      changeBusiness(
                        business._id || business.id,
                        "reject"
                      )
                    }
                    className="min-h-10 flex-1 rounded-full border border-red-300 px-4 font-semibold text-red-700 hover:bg-red-50"
                  >
                    Reject
                  </button>

                </div>

              </div>
            ))}

          </div>
        )}

      </section>

    </main>
  );
}