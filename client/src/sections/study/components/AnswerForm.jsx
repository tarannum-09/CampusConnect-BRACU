// This component lets helpers post an answer with text, code, file links, and resource links.
import { useState } from "react";
import { studyApi } from "../api";
import { splitList, stBtnGhost, stBtnPrimary, stCard, stChip, stInput } from "../utils";
import { ErrorBox } from "./shared";

// Renders the answer composer form for a Study topic.
export default function AnswerForm({ topicId, resolved, onPosted }) {
  const [body, setBody] = useState("");
  const [code, setCode] = useState("");
  const [showCode, setShowCode] = useState(false);
  const [files, setFiles] = useState([]);
  const [fileDraft, setFileDraft] = useState({ name: "", url: "" });
  const [links, setLinks] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  // Appends a validated file link to the answer draft.
  function addFile() {
    const url = fileDraft.url.trim();
    if (!/^https?:\/\/\S+$/i.test(url)) {
      setError("File link must start with http:// or https://");
      return;
    }
    const name = fileDraft.name.trim() || "Attached file";
    setFiles((prev) => [...prev, { name, url }]);
    setFileDraft({ name: "", url: "" });
    setError(null);
  }

  // Posts the answer to /api/study/topics/:id/answers.
  async function submit(event) {
    event.preventDefault();
    if (!body.trim()) return setError("Write your answer first.");
    const linkList = splitList(links.replace(/\n/g, ","));
    if (linkList.some((l) => !/^https?:\/\//i.test(l))) return setError("Links must start with http:// or https://");

    setBusy(true);
    setError(null);
    try {
      const res = await studyApi.postAnswer(topicId, { body: body.trim(), code, files, links: linkList });
      onPosted(res.answer, res.message);
      setBody("");
      setCode("");
      setFiles([]);
      setLinks("");
      setShowCode(false);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className={`${stCard} border-indigo-200 p-5 sm:p-6`}>
      <span className={`${stChip} bg-emerald-50 text-emerald-700`}>Write an answer</span>
      {resolved && <p className="mt-1 text-sm text-kd-mute">This topic is already resolved. New answers won't earn points.</p>}
      <textarea rows={5} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Explain step by step…" className={`${stInput} mt-3 resize-y`} />
      {showCode && (
        <textarea rows={5} value={code} onChange={(e) => setCode(e.target.value)} placeholder="Paste code here" className="mt-3 w-full resize-y rounded-xl bg-kd-ink p-4 font-mono text-[13px] text-gray-100 outline-none" />
      )}
      {files.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-2">
          {files.map((f, idx) => (
            <span key={idx} className={`${stChip} border border-kd-line bg-neutral-50`}>
              {f.name} <button type="button" onClick={() => setFiles((prev) => prev.filter((_, j) => j !== idx))}>✕</button>
            </span>
          ))}
        </div>
      )}
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <input value={fileDraft.name} onChange={(e) => setFileDraft((f) => ({ ...f, name: e.target.value }))} placeholder="File label (optional)" className={`${stInput} sm:w-44`} />
        <input value={fileDraft.url} onChange={(e) => setFileDraft((f) => ({ ...f, url: e.target.value }))} placeholder="File URL: https://…" className={stInput} />
        <button type="button" onClick={addFile} className={`${stBtnGhost} shrink-0`}>Add file</button>
      </div>
      <input value={links} onChange={(e) => setLinks(e.target.value)} placeholder="Reference links (comma separated): https://…" className={`${stInput} mt-3`} />
      <ErrorBox error={error} className="mt-3" />
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => setShowCode((s) => !s)} className={stBtnGhost}>{showCode ? "Remove code" : "Add code"}</button>
        <button disabled={busy} className={`${stBtnPrimary} ml-auto`}>{busy ? "Posting…" : "Post answer"}</button>
      </div>
    </form>
  );
}
