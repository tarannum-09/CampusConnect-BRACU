import { useEffect, useState } from "react";
import { authApi } from "./authApi";

const cardClass = "rounded-2xl border border-kd-line bg-white p-4";
const actionClass = "min-h-9 rounded-lg border border-kd-line px-3 text-xs font-semibold hover:bg-neutral-50 disabled:opacity-50";

export default function CampusModeration() {
  const [reports, setReports] = useState([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [workingId, setWorkingId] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      setReports(await authApi.getMatesReports());
    } catch (problem) {
      setError(problem.message || "Could not load Mates safety reports.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function resolveReport(report, action) {
    setWorkingId(report._id);
    setMessage("");
    setError("");
    try {
      const result = await authApi.resolveMatesReport(report._id, { action });
      setMessage(result.message || "Complaint resolved.");
      await load();
    } catch (problem) {
      setError(problem.message || "Could not resolve complaint.");
    } finally {
      setWorkingId("");
    }
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-kd-mute">Mates &amp; Mobility safety complaints; resolve by dismissing, removing a post, or suspending an account.</p>
        <button type="button" onClick={load} disabled={loading} className={actionClass}>
          {loading ? "Loading..." : "Refresh"}
        </button>
      </div>

      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {message && <p role="status" className="rounded-xl bg-green-50 p-3 text-sm text-green-800">{message}</p>}
      {loading && <p className="text-sm text-kd-mute">Loading complaints...</p>}
      {!loading && reports.length === 0 && <p className={cardClass}>No Mates safety complaints.</p>}

      {reports.map((report) => (
        <article key={report._id} className={cardClass}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold">{report.targetLabel} <span className="font-normal text-kd-mute">({report.targetType})</span></h2>
            <span className="rounded-full bg-neutral-100 px-2.5 py-1 text-xs">{report.status}</span>
          </div>
          <p className="mt-2 text-sm"><span className="font-semibold">{report.reason}</span>{report.details ? ` — ${report.details}` : ""}</p>
          <p className="mt-1 text-xs text-kd-mute">Reported by {report.reporterName}</p>
          {report.status === "Pending" && (
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" disabled={workingId === report._id} onClick={() => resolveReport(report, "dismiss")} className={actionClass}>Dismiss</button>
              {report.targetPostId && <button type="button" disabled={workingId === report._id} onClick={() => resolveReport(report, "remove_post")} className={actionClass}>Remove post</button>}
              <button type="button" disabled={workingId === report._id} onClick={() => resolveReport(report, "suspend_user")} className={actionClass}>Suspend account</button>
            </div>
          )}
        </article>
      ))}
    </section>
  );
}
