// This component renders a single Study Section topic card in list views.
import { getStudyAuth } from "../api";
import { isOwner, isSelectedHelper, shortName, stBtnGhost, stBtnPrimary, stBtnSm, stCard, stChip, timeAgo } from "../utils";
import { Avatar, CourseChip, StatusPill, TypePill, UrgencyTag } from "./shared";

// Displays a summary card for one topic with bookmark and helper actions.
export default function TopicCard({ topic, onBookmark, onApply, onClaim }) {
  const { user } = getStudyAuth();
  const mine = isOwner(topic, user);
  const selected = isSelectedHelper(topic, user);
  const active = ["Open", "In progress"].includes(topic.status);
  const isPaid = topic.requestType === "Paid";
  const authorName = topic.author?.name || "Anonymous";
  const helping = topic.claimedBy && topic.claimedBy.name;

  return (
    <article className={`${stCard} p-4 transition hover:shadow-sm sm:p-5`}>
      <div className="flex items-start gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <CourseChip code={topic.course} />
          <TypePill type={topic.requestType} budget={topic.budget} />
          <StatusPill status={topic.status} />
          {topic.category && <span className={`${stChip} bg-neutral-100 text-kd-mute`}>{topic.category}</span>}
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-3">
          <span className="hidden sm:inline"><UrgencyTag urgency={topic.urgency} /></span>
          <button
            type="button"
            onClick={() => onBookmark?.(topic)}
            aria-label={topic.isBookmarked ? "Remove bookmark" : "Bookmark"}
            className={`text-sm font-semibold ${topic.isBookmarked ? "text-indigo-600" : "text-gray-400 hover:text-kd-ink"}`}
          >
            {topic.isBookmarked ? "★ Saved" : "☆ Save"}
          </button>
        </div>
      </div>

      <a href={`#/topics/${topic._id}`} className="mt-2.5 block">
        <h3 className="text-[17px] font-semibold leading-snug hover:text-indigo-600">{topic.title}</h3>
        <p className="mt-1.5 line-clamp-2 text-sm text-kd-mute">{topic.description}</p>
      </a>

      {topic.tags?.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {topic.tags.map((tag) => (
            <span key={tag} className="rounded-md bg-neutral-100 px-2 py-0.5 text-xs text-kd-mute">#{tag}</span>
          ))}
        </div>
      )}

      <div className="mt-3.5 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-dashed border-kd-line pt-3 text-sm">
        <span className="flex items-center gap-2">
          <Avatar name={authorName} />
          <span className="font-medium">{mine ? "You" : authorName}</span>
          {topic.anonymous && <span className={`${stChip} border border-kd-line bg-white text-kd-mute`}>Anonymous</span>}
        </span>
        <span className="text-xs text-kd-mute">{timeAgo(topic.createdAt)}</span>
        <span className="text-xs text-kd-mute">{topic.answersCount || 0} answers</span>

        <div className="ml-auto flex items-center gap-2">
          {helping && (
            <span className="flex items-center gap-1.5 text-xs text-kd-mute">
              <Avatar name={topic.claimedBy.name} size="xs" />
              <b className="text-kd-ink">{shortName(topic.claimedBy.name)}</b> is helping
            </span>
          )}
          {mine && isPaid && active && (
            <a href={`#/topics/${topic._id}/applicants`} className={`${stBtnGhost} ${stBtnSm}`}>Applicants</a>
          )}
          {!mine && !isPaid && active && !topic.claimedBy && (
            <button type="button" onClick={() => onClaim?.(topic)} className={`${stBtnGhost} ${stBtnSm}`}>I can help</button>
          )}
          {!mine && !isPaid && active && (
            <a href={`#/topics/${topic._id}`} className={`${stBtnPrimary} ${stBtnSm}`}>Answer</a>
          )}
          {!mine && isPaid && selected && active && (
            <a href={`#/topics/${topic._id}`} className={`${stBtnPrimary} ${stBtnSm}`}>Answer</a>
          )}
          {!mine && isPaid && !selected && active && (
            <button type="button" onClick={() => onApply?.(topic)} className={`${stBtnGhost} ${stBtnSm}`}>I can help</button>
          )}
        </div>
      </div>
    </article>
  );
}
