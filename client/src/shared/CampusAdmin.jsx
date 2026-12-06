// This screen lets a CampusConnect admin approve or reject pending section admins.
import { useEffect, useState } from "react";
import { authApi, clearAuth, getAuth } from "./authApi";

export default function CampusAdmin() {
  const [admins, setAdmins] = useState([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function load() {
    try {
      setAdmins(await authApi.pendingAdmins());
      setError("");
    } catch (e) {
      setError(e.message);
    }
  }

  useEffect(() => { load(); }, []);

  async function change(id, action) {
    try {
      const data = action === "approve" ? await authApi.approveAdmin(id) : await authApi.rejectAdmin(id);
      setMessage(data.message);
      load();
    } catch (e) {
      setError(e.message);
    }
  }

  const auth = getAuth();
  if (auth.user?.role !== "campus_admin") {
    return <main className="mx-auto max-w-md px-4 py-10"><p className="rounded-2xl bg-red-50 p-4 text-red-700">CampusConnect admin login required.</p></main>;
  }

  return (
    <main className="mx-auto min-h-screen max-w-4xl px-4 py-8">
      <div className="mb-5 flex items-center justify-between">
        <h1 className="text-2xl font-bold">CampusConnect admin</h1>
        <button className="min-h-10 rounded-full border border-kd-line px-4" onClick={() => { clearAuth(); window.location.assign("/login"); }}>Logout</button>
      </div>
      {error && <p className="mb-3 rounded-xl bg-red-50 p-3 text-red-700">{error}</p>}
      {message && <p className="mb-3 rounded-xl bg-green-50 p-3 text-kd-green-deep">{message}</p>}
      {admins.length === 0 && <p className="rounded-2xl border border-dashed border-kd-line py-12 text-center text-kd-mute">No pending section admins.</p>}
      <ul className="space-y-3">
        {admins.map((admin) => (
          <li key={admin.id} className="rounded-2xl border border-kd-line p-4">
            <p className="font-semibold">{admin.name}</p>
            <p className="text-sm text-kd-mute">{admin.email} · {admin.section}</p>
            <div className="mt-3 flex gap-2">
              <button className="min-h-10 rounded-full bg-kd-green-deep px-4 font-semibold text-white" onClick={() => change(admin.id, "approve")}>Approve</button>
              <button className="min-h-10 rounded-full border border-red-300 px-4 font-semibold text-red-700" onClick={() => change(admin.id, "reject")}>Reject</button>
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}
