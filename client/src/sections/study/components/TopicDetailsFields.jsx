// This component renders course, category, tags, urgency, attachments, and anonymity fields for PostTopic.
import { useState } from "react";
import { CATEGORIES, COURSES, URGENCIES, stBtnGhost, stInput } from "../utils";
import { Toggle } from "./shared";

// Displays the metadata fields (course, category, tags, urgency, attachments, anonymous) on PostTopic.
export default function TopicDetailsFields({ form, setForm, setField, customCourse, setCustomCourse }) {
  const [attach, setAttach] = useState({ name: "", url: "" });
  const [attachError, setAttachError] = useState("");

  // Adds a validated attachment link to the topic draft.
  function addAttachment() {
    const url = attach.url.trim();
    if (!/^https?:\/\/\S+$/i.test(url)) return setAttachError("Paste a link starting with http:// or https://.");
    setForm((f) => ({ ...f, attachments: [...f.attachments, { name: attach.name.trim() || "Attachment", url }] }));
    setAttach({ name: "", url: "" });
    setAttachError("");
  }

  return (
    <>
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

      <label className="mt-4 block text-sm font-medium" htmlFor="st-tags">Extra topic keywords (optional, comma separated)</label>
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
        <div><p className="text-sm font-medium">Post anonymously</p><p className="text-xs text-kd-mute">Identity hidden from peers; visible only to moderators.</p></div>
        <Toggle checked={form.anonymous} onChange={setField("anonymous")} label="Post anonymously" />
      </div>
    </>
  );
}
