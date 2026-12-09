// This component displays live keyword/tag-matched resolved topic suggestions while typing a title.
import { timeAgo } from "../utils";
import { CourseChip } from "./shared";

// Highlights matched query words inside suggested topic titles.
function HighlightTitle({ text, query }) {
  const words = query.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length >= 2);
  if (!words.length) return text;
  const rx = new RegExp(`(${words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "gi");
  return text.split(rx).map((part, idx) =>
    words.includes(part.toLowerCase()) ? <mark key={idx} className="rounded bg-amber-100 px-0.5 text-kd-ink">{part}</mark> : part
  );
}

// Renders similar resolved topic suggestions below the topic title input.
export default function SimilarSuggestions({ query, suggestions, onHide }) {
  if (!suggestions || suggestions.length === 0) return null;

  return (
    <div className="mt-2 overflow-hidden rounded-xl border border-kd-line bg-white shadow-sm">
      <div className="flex items-center justify-between bg-neutral-50 px-4 py-2 text-[11px] font-semibold uppercase tracking-wide text-kd-mute">
        <span>Similar resolved topics (keywords & tags)</span>
        <button type="button" onClick={onHide} className="text-kd-ink hover:text-indigo-600">Hide</button>
      </div>
      {suggestions.map((item) => (
        <a key={item._id} href={`#/topics/${item._id}`} className="flex items-start justify-between gap-3 border-t border-kd-line px-4 py-3 hover:bg-neutral-50">
          <div className="min-w-0">
            <p className="text-sm font-medium"><HighlightTitle text={item.title} query={query} /></p>
            <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-kd-mute">
              <CourseChip code={item.course} />
              <span>{item.answersCount} answers</span>
              {item.bestAnswerBy && <span>· best answer by {item.bestAnswerBy}</span>}
              {item.resolvedAt && <span>· resolved {timeAgo(item.resolvedAt)}</span>}
            </p>
          </div>
          <span className="shrink-0 text-sm font-medium text-indigo-600">Open →</span>
        </a>
      ))}
    </div>
  );
}
