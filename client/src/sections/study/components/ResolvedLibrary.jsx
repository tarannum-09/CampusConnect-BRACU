// This screen displays resolved Study Section topics and accepted best-answer summaries.
import { useEffect, useState } from "react";
import { studyApi } from "../api";
import { COURSES, stCard, stChip, timeAgo } from "../utils";
import MyTrustCard from "./MyTrustCard";
import PostCta from "./PostCta";
import { Avatar, Breadcrumb, CourseChip, Empty, ErrorBox, Spinner, StatusPill, TrustPill } from "./shared";
import StudyTabs from "./StudyTabs";

// Renders a filter select control for ResolvedLibrary.
function FilterSelect({ label, value, onChange, options }) {
  return (
    <label className="flex items-center gap-1 rounded-xl border border-kd-line bg-white px-3 text-sm">
      <span className="text-kd-mute">{label}:</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="min-w-0 flex-1 bg-transparent py-2.5 font-semibold outline-none">
        {options.map(([val, text]) => <option key={val} value={val}>{text}</option>)}
      </select>
    </label>
  );
}

// Lists resolved Study topics sorted by upvotes or recency.
export default function ResolvedLibrary() {
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [course, setCourse] = useState("");
  const [tag, setTag] = useState("");
  const [sort, setSort] = useState("upvotes");
  const [topics, setTopics] = useState([]);
  const [allTags, setAllTags] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQ(q.trim()), 300);
    return () => clearTimeout(timer);
  }, [q]);

  useEffect(() => {
    studyApi.resolved({}).then((res) => setAllTags([...new Set(res.topics.flatMap((t) => t.tags || []))].sort())).catch(() => {});
  }, []);

  useEffect(() => {
    let live = true;
    setLoading(true);
    studyApi.resolved({ q: debouncedQ, course, tag, sort })
      .then((res) => { if (live) { setTopics(res.topics); setError(null); } })
      .catch((err) => { if (live) setError(err); })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [debouncedQ, course, tag, sort]);

  // Toggles bookmark state on a resolved library card.
  async function onBookmark(topic) {
    try {
      const res = await studyApi.toggleBookmark(topic._id);
      setTopics((list) => list.map((item) => (item._id === topic._id ? { ...item, isBookmarked: res.bookmarked } : item)));
      setRefreshKey((k) => k + 1);
    } catch (err) {
      setError(err);
    }
  }

  return (
    <div>
      <Breadcrumb items={[{ label: "Study", to: "#/" }, { label: "Resolved library" }]} />
      <h1 className="text-3xl font-bold tracking-tight">Resolved library</h1>
      <p className="mt-1 text-sm text-kd-mute">Answered topics, ranked by best answers and upvotes.</p>

      <div className="mt-6"><StudyTabs active="resolved" refreshKey={refreshKey} /></div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_170px_170px_190px]">
        <label className="flex items-center gap-2.5 rounded-xl border border-kd-line bg-white px-3.5 py-2.5 focus-within:border-indigo-600 sm:col-span-2 lg:col-span-1">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search resolved answers…" className="w-full bg-transparent text-sm outline-none" />
        </label>
        <FilterSelect label="Course" value={course} onChange={setCourse} options={[["", "All"], ...COURSES.map((c) => [c.code, c.code])]} />
        <FilterSelect label="Tag" value={tag} onChange={setTag} options={[["", "Any"], ...allTags.map((t) => [t, t])]} />
        <FilterSelect label="Sort" value={sort} onChange={setSort} options={[["upvotes", "Most upvoted"], ["recent", "Recently resolved"]]} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <section className="min-w-0 space-y-4">
          <ErrorBox error={error} />
          {loading && <Spinner />}
          {!loading && topics.length === 0 && <Empty title="No resolved topics match">Try another keyword, course or tag.</Empty>}
          {!loading && topics.map((topic) => (
            <article key={topic._id} className={`${stCard} p-4 sm:p-5`}>
              <div className="flex items-start gap-2">
                <div className="flex flex-wrap gap-1.5"><CourseChip code={topic.course} /><StatusPill status={topic.status} /></div>
                <button type="button" onClick={() => onBookmark(topic)} className={`ml-auto text-sm font-semibold ${topic.isBookmarked ? "text-indigo-600" : "text-gray-400 hover:text-kd-ink"}`}>
                  {topic.isBookmarked ? "★ Saved" : "☆ Save"}
                </button>
              </div>
              <a href={`#/topics/${topic._id}`}><h3 className="mt-2.5 text-[17px] font-semibold leading-snug hover:text-indigo-600">{topic.title}</h3></a>
              {topic.bestAnswer && (
                <div className="mt-3 rounded-xl border-l-4 border-violet-500 bg-violet-50/70 p-3.5">
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className={`${stChip} bg-white text-violet-700`}>Best answer</span>
                    <Avatar name={topic.bestAnswer.author?.name} size="xs" />
                    <span className="font-semibold">{topic.bestAnswer.author?.name}</span>
                    <TrustPill score={topic.bestAnswer.author?.trustScore} label={topic.bestAnswer.author?.trustLabel} />
                    <span className="ml-auto text-xs text-kd-mute">👍 {topic.bestAnswer.upvotes}</span>
                  </div>
                  <p className="mt-2 text-sm text-gray-700">{topic.bestAnswer.excerpt}{topic.bestAnswer.excerpt.length >= 180 && "…"}</p>
                </div>
              )}
              <div className="mt-3 flex items-center justify-between text-sm">
                <span className="text-xs text-kd-mute">{topic.answersCount} answers · resolved {timeAgo(topic.resolvedAt)}</span>
                <a href={`#/topics/${topic._id}`} className="font-medium text-indigo-600">Read full thread →</a>
              </div>
            </article>
          ))}
        </section>
        <aside className="space-y-4"><PostCta /><MyTrustCard /></aside>
      </div>
    </div>
  );
}
