// This screen displays curated Study notes and past questions, with admin add/delete controls.
import { useEffect, useState } from "react";
import { getStudyAuth, studyApi } from "../api";
import { COURSES, RESOURCE_TYPES, stBtnGhost, stBtnPrimary, stBtnSm, stCard, stChip, stInput } from "../utils";
import MyTrustCard from "./MyTrustCard";
import PostCta from "./PostCta";
import { Breadcrumb, CourseChip, Empty, ErrorBox, Notice, Spinner } from "./shared";
import StudyTabs from "./StudyTabs";

// Renders curated notes and past questions with filters and admin management.
export default function Resources() {
  const { user } = getStudyAuth();
  const isAdmin = ["admin", "campus_admin"].includes(user?.role);

  const [q, setQ] = useState("");
  const [course, setCourse] = useState("");
  const [type, setType] = useState("");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [form, setForm] = useState({ title: "", course: "CSE221", resourceType: "Notes", semester: "", description: "", url: "" });

  // Loads curated resources matching current filters.
  async function loadResources() {
    setLoading(true);
    try {
      const res = await studyApi.resources({ q: q.trim(), course, type });
      setItems(res.resources);
      setError(null);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadResources(); }, [q, course, type]);

  // Submits a new curated resource (admin only).
  async function addItem(event) {
    event.preventDefault();
    setError(null);
    try {
      const res = await studyApi.addResource(form);
      setNotice(res.message);
      setForm({ title: "", course: "CSE221", resourceType: "Notes", semester: "", description: "", url: "" });
      await loadResources();
    } catch (err) {
      setError(err);
    }
  }

  // Deletes a curated resource (admin only).
  async function removeItem(id) {
    try {
      const res = await studyApi.deleteResource(id);
      setNotice(res.message);
      await loadResources();
    } catch (err) {
      setError(err);
    }
  }

  return (
    <div>
      <Breadcrumb items={[{ label: "Study", to: "#/" }, { label: "Curated resources" }]} />
      <h1 className="text-3xl font-bold tracking-tight">Curated resources</h1>
      <p className="mt-1 text-sm text-kd-mute">Verified course notes, slides, and past exam questions.</p>

      <div className="mt-6"><StudyTabs active="resources" /></div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search notes or past questions…" className={stInput} />
        <select value={course} onChange={(e) => setCourse(e.target.value)} className={stInput}>
          <option value="">All courses</option>
          {COURSES.map((c) => <option key={c.code} value={c.code}>{c.code} · {c.name}</option>)}
        </select>
        <select value={type} onChange={(e) => setType(e.target.value)} className={stInput}>
          <option value="">All types</option>
          {RESOURCE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <section className="min-w-0 space-y-4">
          {notice && <Notice>{notice}</Notice>}
          <ErrorBox error={error} />

          {isAdmin && (
            <form onSubmit={addItem} className={`${stCard} space-y-3 p-5`}>
              <h2 className="font-semibold">Add curated resource (Admin)</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <input value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} placeholder="Resource title" className={stInput} required />
                <input value={form.course} onChange={(e) => setForm((f) => ({ ...f, course: e.target.value.toUpperCase() }))} placeholder="Course (e.g. CSE221)" className={stInput} required />
                <select value={form.resourceType} onChange={(e) => setForm((f) => ({ ...f, resourceType: e.target.value }))} className={stInput}>
                  {RESOURCE_TYPES.map((t) => <option key={t}>{t}</option>)}
                </select>
                <input value={form.semester} onChange={(e) => setForm((f) => ({ ...f, semester: e.target.value }))} placeholder="Semester (optional)" className={stInput} />
              </div>
              <input value={form.url} onChange={(e) => setForm((f) => ({ ...f, url: e.target.value }))} placeholder="https://… link to PDF or notes" className={stInput} required />
              <input value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} placeholder="Short description (optional)" className={stInput} />
              <button className={stBtnPrimary}>Add resource</button>
            </form>
          )}

          {loading && <Spinner />}
          {!loading && items.length === 0 && <Empty title="No resources found">Try changing the search or course filter.</Empty>}
          {!loading && items.map((res) => (
            <article key={res._id} className={`${stCard} p-5`}>
              <div className="flex flex-wrap items-center gap-2">
                <CourseChip code={res.course} />
                <span className={`${stChip} bg-indigo-50 text-indigo-700`}>{res.resourceType}</span>
                {res.semester && <span className="text-xs text-kd-mute">{res.semester}</span>}
              </div>
              <h3 className="mt-2 text-lg font-semibold">{res.title}</h3>
              {res.description && <p className="mt-1 text-sm text-kd-mute">{res.description}</p>}
              <div className="mt-3 flex items-center justify-between gap-3">
                <a href={res.url} target="_blank" rel="noreferrer" className="text-sm font-semibold text-indigo-600 hover:underline">Open resource →</a>
                {isAdmin && (
                  <button type="button" onClick={() => removeItem(res._id)} className={`${stBtnGhost} ${stBtnSm} text-red-600`}>Delete</button>
                )}
              </div>
            </article>
          ))}
        </section>
        <aside className="space-y-4"><PostCta /><MyTrustCard /></aside>
      </div>
    </div>
  );
}
