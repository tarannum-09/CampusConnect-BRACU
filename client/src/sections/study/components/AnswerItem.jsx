// This component renders one Study Section answer with upvote, edit, delete, and best-answer controls.
import { useState } from "react";
import { getStudyAuth, studyApi } from "../api";
import { idOf, stBtnGhost, stBtnPrimary, stBtnSm, stCard, stChip, stInput, timeAgo, userIdOf } from "../utils";
import { Avatar, ErrorBox, TrustPill } from "./shared";
import ProfileTrigger from "./ProfileTrigger";

// Displays a single answer card and handles upvote, edit, delete, and best-answer actions.
export default function AnswerItem({ answer, topicId, topicStatus, isPaid = false, isTopicOwner, onChanged }) {
  const { user } = getStudyAuth();
  const isAuthor = idOf(answer.author) === userIdOf(user);
  const canMarkBest = isTopicOwner && ["Open", "In progress"].includes(topicStatus) && !isPaid;
  const [editing, setEditing] = useState(false);
  const [body, setBody] = useState(answer.body);
  const [code, setCode] = useState(answer.code || "");
  const [error, setError] = useState(null);

  // Saves edits to the caller's answer.
  async function saveEdit(event) {
    event.preventDefault();
    try {
      await studyApi.updateAnswer(answer._id, { body, code });
      setEditing(false);
      await onChanged();
    } catch (err) {
      setError(err);
    }
  }

  // Deletes the caller's non-best answer.
  async function removeAnswer() {
    if (!window.confirm("Delete this answer?")) return;
    try {
      await studyApi.deleteAnswer(answer._id);
      await onChanged();
    } catch (err) {
      setError(err);
    }
  }

  // Toggles upvote or marks this answer as best.
  async function handleAction(action) {
    try {
      const res = await action();
      await onChanged(res?.message);
    } catch (err) {
      setError(err);
    }
  }

  return (
    <article className={`${stCard} p-4 sm:p-5 ${answer.isBest ? "border-violet-300 ring-1 ring-violet-200" : ""}`}>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        {answer.isBest && <span className={`${stChip} bg-violet-50 text-violet-700`}>Best answer</span>}
        <ProfileTrigger user={answer.author} topicId={topicId}>
          <Avatar name={answer.author?.name} />
          <span className="font-semibold">{answer.author?.name}</span>
        </ProfileTrigger>
        <TrustPill score={answer.author?.trustScore} label={answer.author?.trustLabel} />
        <span className="text-xs text-kd-mute">{timeAgo(answer.createdAt)}</span>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          {!isAuthor && (
            <button type="button" onClick={() => handleAction(() => studyApi.toggleUpvote(answer._id))} className={`${stBtnGhost} ${stBtnSm} ${answer.hasUpvoted ? "border-indigo-500 text-indigo-600" : ""}`}>
              👍 {answer.upvoteCount}
            </button>
          )}
          {isAuthor && <span className="text-xs text-kd-mute">👍 {answer.upvoteCount}</span>}
          {isAuthor && !editing && <button type="button" onClick={() => setEditing(true)} className={`${stBtnGhost} ${stBtnSm}`}>Edit</button>}
          {isAuthor && !answer.isBest && <button type="button" onClick={removeAnswer} className={`${stBtnGhost} ${stBtnSm} text-red-600`}>Delete</button>}
          {canMarkBest && (
            <button type="button" onClick={() => handleAction(() => studyApi.markBestAnswer(answer._id))} className={`${stBtnPrimary} ${stBtnSm}`}>Mark best</button>
          )}
        </div>
      </div>

      <ErrorBox error={error} className="mt-2" />
      {editing ? (
        <form onSubmit={saveEdit} className="mt-3 space-y-2">
          <textarea rows={4} value={body} onChange={(e) => setBody(e.target.value)} className={stInput} />
          <textarea rows={3} value={code} onChange={(e) => setCode(e.target.value)} placeholder="Code (optional)" className="w-full rounded-xl bg-kd-ink p-3 font-mono text-xs text-gray-100" />
          <div className="flex gap-2">
            <button className={`${stBtnPrimary} ${stBtnSm}`}>Save</button>
            <button type="button" onClick={() => setEditing(false)} className={`${stBtnGhost} ${stBtnSm}`}>Cancel</button>
          </div>
        </form>
      ) : (
        <>
          <p className="mt-3 whitespace-pre-wrap text-[15px] leading-relaxed text-gray-800">{answer.body}</p>
          {answer.code && <pre className="mt-3 overflow-x-auto rounded-xl bg-kd-ink p-4 text-[13px] text-gray-100">{answer.code}</pre>}
          {answer.files?.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {answer.files.map((file, idx) => (
                <a key={idx} href={file.url} target="_blank" rel="noreferrer" className="rounded-lg border border-kd-line px-3 py-1.5 text-xs font-medium text-indigo-600 hover:bg-neutral-50">
                  📎 {file.name}
                </a>
              ))}
            </div>
          )}
          {answer.links?.length > 0 && (
            <div className="mt-3 flex flex-col gap-1">
              {answer.links.map((link) => (
                <a key={link} href={link} target="_blank" rel="noreferrer" className="truncate text-sm text-indigo-600 hover:underline">{link}</a>
              ))}
            </div>
          )}
        </>
      )}
    </article>
  );
}
