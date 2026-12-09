// This component renders the live topic preview card and draft controls on PostTopic.
import { stBtnPrimary, stCard } from "../utils";
import { Avatar, CourseChip, ErrorBox, StatusPill, TypePill } from "./shared";

// Returns the submit button text using plain if statements.
function getSubmitLabel(busy, editing, isPaid) {
  if (busy) return "Saving…";
  if (editing) return "Save changes";
  if (isPaid) return "Post paid request";
  return "Post topic";
}

// Displays the right-rail live preview, submit button, and local draft buttons.
export default function TopicPreviewCard({ form, userName, editing, busy, error, draftSaved, hasDraft, onSaveDraft, onDiscardDraft }) {
  const authorLabel = form.anonymous ? "Anonymous" : userName;
  const submitLabel = getSubmitLabel(busy, editing, form.requestType === "Paid");

  return (
    <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
      <div className={`${stCard} p-5`}>
        <p className="text-xs font-semibold uppercase tracking-wide text-kd-mute">Preview</p>
        <div className="mt-3 rounded-xl bg-neutral-50 p-4">
          <div className="flex flex-wrap gap-1.5">
            <CourseChip code={form.course || "COURSE"} />
            <TypePill type={form.requestType} budget={form.budget} />
            <StatusPill status="Open" />
          </div>
          <p className="mt-2.5 font-semibold leading-snug">{form.title || "Your topic title"}</p>
          <div className="mt-4 flex items-center gap-1.5 text-xs text-kd-mute">
            <Avatar name={authorLabel} size="xs" />
            <span>{authorLabel} · {form.urgency}</span>
          </div>
        </div>
      </div>

      <ErrorBox error={error} />
      <button disabled={busy} className={`${stBtnPrimary} w-full py-3 text-base`}>{submitLabel}</button>

      {!editing && (
        <div className="flex items-center justify-center gap-4 text-sm">
          <button type="button" onClick={onSaveDraft} className="font-medium">
            {draftSaved ? "Draft saved ✓" : "Save as draft"}
          </button>
          {hasDraft && <button type="button" onClick={onDiscardDraft} className="text-kd-mute">Discard draft</button>}
        </div>
      )}
    </aside>
  );
}
