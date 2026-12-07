// This screen creates or edits a Study Section topic with similar-resolved suggestions.
import { useEffect, useState } from "react";
import { getStudyAuth, studyApi } from "../api";
import { CATEGORIES, COURSES, URGENCIES, splitList, stBtnGhost, stBtnPrimary, stCard, stInput, trustLabel } from "../utils";
import { Avatar, Breadcrumb, CourseChip, ErrorBox, Spinner, StatusPill, Toggle, TrustPill, TypePill } from "./shared";
import SimilarSuggestions from "./SimilarSuggestions";

const DRAFT_KEY = "cc_st_topic_draft";
const EMPTY = {
  title: "", description: "", course: "CSE221", category: "Concept", tags: "",
  urgency: "No rush", attachments: [], anonymous: false, requestType: "Unpaid", budget: "", minTrust: 0,
};

// Loads a saved local topic draft if present.
function loadDraft() {
  try { return JSON.parse(localStorage.getItem(DRAFT_KEY)); } catch { return null; }
}

// Renders the create/edit Study topic form.
export default function PostTopic({ id }) {
  const editing = Boolean(id);
  const { user } = getStudyAuth();
  const [form, setForm] = useState(() => (editing ? EMPTY : { ...EMPTY, ...(loadDraft() || {}) }));
  const [customCourse, setCustomCourse] = useState(false);
  const [loading, setLoading] = useState(editing);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [draftSaved, setDraftSaved] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(true);
  const [attach, setAttach] = useState({ name: "", url: "" });
  const [attachError, setAttachError] = useState("");

  const setField = (field) => (value) => setForm((prev) => ({ ...prev, [field]: value }));
  const isPaid = form.requestType === "Paid";

  useEffect(() => {
    if (!editing) return;
    studyApi.topic(id)
      .then(({ topic }) => {
        setForm({
          title: topic.title, description: topic.description, course: topic.course, category: topic.category,
          tags: (topic.tags || []).join(", "), urgency: topic.urgency, attachments: topic.attachments || [],
          anonymous: topic.anonymous, requestType: topic.requestType, budget: topic.budget || "", minTrust: topic.minTrust || 0,
        });
        setCustomCourse(!COURSES.some((c) => c.code === topic.course));
      })
      .catch(setError)
      .finally(() => setLoading(false));
  }, [editing, id]);

  useEffect(() => {
    const q = form.title.trim();
    if (q.length < 3) { setSuggestions([]); return; }
    const timer = setTimeout(() => { studyApi.similar(q).then((r) => setSuggestions(r.suggestions)).catch(() => setSuggestions([])); }, 300);
    return () => clearTimeout(timer);
  }, [form.title]);

  // Adds a validated attachment link to the form.
  function addAttachment() {
    const url = attach.url.trim();
    if (!/^https?:\/\/\S+$/i.test(url)) return setAttachError("Paste a link starting with http:// or https://.");
    setForm((f) => ({ ...f, attachments: [...f.attachments, { name: attach.name.trim() || "Attachment", url }] }));
    setAttach({ name: "", url: "" });
    setAttachError("");
  }

  // Validates and submits the topic form to the Study API.
  async function submit(event) {
    event.preventDefault();
    setError(null);
    if (!form.title.trim() || !form.description.trim() || !form.course.trim()) return setError("Title, description and course are required.");
    if (isPaid && !(Number(form.budget) > 0)) return setError("A paid request needs a budget greater than 0.");

    setBusy(true);
    try {
      const payload = {
        title: form.title.trim(), description: form.description.trim(), course: form.course.trim().toUpperCase(),
        category: form.category, tags: splitList(form.tags).map((t) => t.toLowerCase()), urgency: form.urgency,
        attachments: form.attachments, anonymous: form.anonymous, requestType: form.requestType,
        budget: isPaid ? Number(form.budget) : 0, minTrust: isPaid ? Number(form.minTrust) : 0,
      };
      if (editing) {
        delete payload.requestType;
        await studyApi.updateTopic(id, payload);
        window.location.hash = `#/topics/${id}`;
      } else {
        const res = await studyApi.createTopic(payload);
        localStorage.removeItem(DRAFT_KEY);
        window.location.hash = `#/topics/${res.topic._id}`;
      }
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  }

  if (loading) return <Spinner />;
  const minTrustText = Number(form.minTrust) === 0 ? "Any" : `${form.minTrust}+`;
  const submitLabel = busy ? "Saving…" : editing ? "Save changes" : isPaid ? "Post paid request" : "Post topic";

  return (
    <form onSubmit={submit}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <Breadcrumb items={[{ label: "Study", to: "#/" }, { label: editing ? "Edit topic" : "New topic" }]} />
          <h1 className="text-3xl font-bold tracking-tight">{editing ? "Edit topic" : "Post a topic"}</h1>
        </div>
        <a href={editing ? `#/topics/${id}` : "#/"} className="mt-6 text-sm font-medium text-kd-mute hover:text-kd-ink">✕ Cancel</a>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className={`${stCard} min-w-0 p-5 sm:p-6`}>
          <h2 className="text-lg font-semibold">1. Topic details</h2>
          <label className="mt-4 block text-sm font-medium" htmlFor="st-title">Title</label>
          <input id="st-title" value={form.title} maxLength={120} onChange={(e) => { setField("title")(e.target.value); setShowSuggestions(true); }} placeholder="e.g. Need help with Dijkstra & DP" className={`${stInput} mt-1.5`} />
          {showSuggestions && <SimilarSuggestions query={form.title} suggestions={suggestions} onHide={() => setShowSuggestions(false)} />}

          <label className="mt-4 block text-sm font-medium" htmlFor="st-desc">Description</label>
          <textarea id="st-desc" rows={5} value={form.description} onChange={(e) => setField("description")(e.target.value)} placeholder="Describe what you tried and where you got stuck." className={`${stInput} mt-1.5 resize-y`} />

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium" htmlFor="st-course">Course</label>
              {customCourse ? (
                <div className="mt-1.5 flex gap-2">
                  <input id="st-course" value={form.course} onChange={(e) => setField("course")(e.target.value.toUpperCase())} placeholder="e.g. CSE330" className={stInput} />
                  <button type="button" onClick={() => { setCustomCourse(false); setField("course")("CSE221"); }} className={stBtnGhost}>List</button>
                </div>
              ) : (
                <select id="st-course" value={form.course} onChange={(e) => { if (e.target.value === "__other") { setCustomCourse(true); setField("course")(""); } else setField("course")(e.target.value); }} className={`${stInput} mt-1.5`}>
                  {COURSES.map((c) => <option key={c.code} value={c.code}>{c.code} · {c.name}</option>)}
                  <option value="__other">Other course…</option>
                </select>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium" htmlFor="st-cat">Category</label>
              <select id="st-cat" value={form.category} onChange={(e) => setField("category")(e.target.value)} className={`${stInput} mt-1.5`}>
                {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
          </div>

          <label className="mt-4 block text-sm font-medium" htmlFor="st-tags">Tags (comma separated)</label>
          <input id="st-tags" value={form.tags} onChange={(e) => setField("tags")(e.target.value)} placeholder="dijkstra, dp, graphs" className={`${stInput} mt-1.5`} />

          <p className="mt-4 text-sm font-medium">Urgency</p>
          <div className="mt-1.5 inline-flex flex-wrap rounded-xl bg-neutral-100 p-1 text-sm">
            {URGENCIES.map((u) => (
              <button key={u} type="button" onClick={() => setField("urgency")(u)} className={`rounded-lg px-3 py-1.5 font-medium ${form.urgency === u ? "bg-white shadow-sm" : "text-kd-mute"}`}>{u}</button>
            ))}
          </div>

          <p className="mt-5 text-sm font-medium">Attachments</p>
          {form.attachments.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {form.attachments.map((att, idx) => (
                <span key={idx} className="inline-flex items-center gap-2 rounded-xl border border-kd-line px-3 py-1.5 text-xs">
                  <a href={att.url} target="_blank" rel="noreferrer" className="font-medium text-indigo-600">{att.name}</a>
                  <button type="button" onClick={() => setForm((f) => ({ ...f, attachments: f.attachments.filter((_, j) => j !== idx) }))}>✕</button>
                </span>
              ))}
            </div>
          )}
          <div className="mt-2 flex flex-col gap-2 rounded-xl border border-dashed border-kd-line p-3 sm:flex-row">
            <input value={attach.name} onChange={(e) => setAttach((a) => ({ ...a, name: e.target.value }))} placeholder="Label (optional)" className={`${stInput} sm:w-44`} />
            <input value={attach.url} onChange={(e) => setAttach((a) => ({ ...a, url: e.target.value }))} placeholder="https://…" className={stInput} />
            <button type="button" onClick={addAttachment} className={`${stBtnGhost} shrink-0`}>Add</button>
          </div>
          {attachError && <p className="mt-1 text-xs text-red-600">{attachError}</p>}

          <div className="mt-5 flex items-center justify-between gap-3 rounded-xl bg-neutral-50 p-4">
            <div>
              <p className="text-sm font-medium">Post anonymously</p>
              <p className="text-xs text-kd-mute">Identity hidden from peers; visible only to moderators.</p>
            </div>
            <Toggle checked={form.anonymous} onChange={setField("anonymous")} label="Post anonymously" />
          </div>

          <h2 className="mt-8 border-t border-kd-line pt-6 text-lg font-semibold">2. Request type</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {[["Unpaid", "Anyone can claim and answer."], ["Paid", "Set a budget and minimum helper trust score."]].map(([t, desc]) => (
              <button key={t} type="button" disabled={editing} onClick={() => setField("requestType")(t)} className={`rounded-xl border p-4 text-left ${form.requestType === t ? "border-indigo-600 bg-indigo-50/50 ring-2 ring-indigo-600/20" : "border-kd-line"}`}>
                <span className="font-semibold">{t}</span>
                <span className="mt-1 block text-sm text-kd-mute">{desc}</span>
              </button>
            ))}
          </div>

          {isPaid && (
            <div className="mt-4 grid gap-5 rounded-xl border border-amber-300 bg-amber-50/60 p-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium" htmlFor="st-budget">Budget (BDT)</label>
                <input id="st-budget" type="number" min="1" value={form.budget} onChange={(e) => setField("budget")(e.target.value)} placeholder="1200" className={`${stInput} mt-1.5`} />
              </div>
              <div>
                <p className="text-sm font-medium">Minimum helper trust rating</p>
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-2xl font-bold tabular-nums">{minTrustText}</span>
                  {Number(form.minTrust) > 0 && <TrustPill score={Number(form.minTrust)} label={trustLabel(Number(form.minTrust))} />}
                </div>
                <input type="range" min="0" max="100" step="5" value={form.minTrust} onChange={(e) => setField("minTrust")(e.target.value)} className="mt-3 w-full accent-indigo-600" aria-label="Minimum helper trust rating" />
              </div>
            </div>
          )}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className={`${stCard} p-5`}>
            <p className="text-xs font-semibold uppercase tracking-wide text-kd-mute">Preview</p>
            <div className="mt-3 rounded-xl bg-neutral-50 p-4">
              <div className="flex flex-wrap gap-1.5"><CourseChip code={form.course || "COURSE"} /><TypePill type={form.requestType} budget={form.budget} /><StatusPill status="Open" /></div>
              <p className="mt-2.5 font-semibold leading-snug">{form.title || "Your topic title"}</p>
              <div className="mt-4 flex items-center gap-1.5 text-xs text-kd-mute">
                <Avatar name={form.anonymous ? "Anonymous" : user?.name} size="xs" />
                <span>{form.anonymous ? "Anonymous" : user?.name} · {form.urgency}</span>
              </div>
            </div>
          </div>
          <ErrorBox error={error} />
          <button disabled={busy} className={`${stBtnPrimary} w-full py-3 text-base`}>{submitLabel}</button>
          {!editing && (
            <div className="flex items-center justify-center gap-4 text-sm">
              <button type="button" onClick={() => { localStorage.setItem(DRAFT_KEY, JSON.stringify(form)); setDraftSaved(true); setTimeout(() => setDraftSaved(false), 2000); }} className="font-medium">
                {draftSaved ? "Draft saved ✓" : "Save as draft"}
              </button>
              {loadDraft() && <button type="button" onClick={() => { localStorage.removeItem(DRAFT_KEY); setForm(EMPTY); }} className="text-kd-mute">Discard draft</button>}
            </div>
          )}
        </aside>
      </div>
    </form>
  );
}
