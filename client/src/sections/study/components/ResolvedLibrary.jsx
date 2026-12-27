// This screen displays resolved Study Section topics with a collapsible course-code tag filter.
import { useEffect, useState } from "react";
import { studyApi } from "../api";
import { COURSES, stBtnGhost, stBtnSm, stCard, stChip, timeAgo } from "../utils";
import MyTrustCard from "./MyTrustCard";
import PostCta from "./PostCta";
import ProfileTrigger from "./ProfileTrigger";
import { Avatar, Breadcrumb, CourseChip, Empty, ErrorBox, Spinner, StatusPill, TrustPill } from "./shared";
import StudyTabs from "./StudyTabs";

// Lists resolved Study topics sorted by upvotes or recency.
export default function ResolvedLibrary() {
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [course, setCourse] = useState("");
  const [sort, setSort] = useState("upvotes");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [topics, setTopics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQ(q.trim()), 300);
    return () => clearTimeout(timer);
  }, [q]);

  useEffect(() => {
    let live = true;
    setLoading(true);
    studyApi.resolved({ q: debouncedQ, course, sort })
      .then((res) => { if (live) { setTopics(res.topics); setError(null); } })
      .catch((err) => { if (live) setError(err); })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [debouncedQ, course, sort]);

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

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="flex flex-1 items-center gap-2.5 rounded-xl border border-kd-line bg-white px-3.5 py-2.5 focus-within:border-indigo-600">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search resolved answers…" className="w-full bg-transparent text-sm outline-none" />
        </label>
        <label className="flex items-center gap-1 rounded-xl border border-kd-line bg-white px-3 text-sm">
          <span className="text-kd-mute">Sort:</span>
          <select value={sort} onChange={(e) => setSort(e.target.value)} className="bg-transparent py-2.5 font-semibold outline-none">
            <option value="upvotes">Most upvoted</option>
            <option value="recent">Recently resolved</option>
          </select>
        </label>
        <button type="button" onClick={() => setFiltersOpen((o) => !o)} aria-expanded={filtersOpen} className={`${stBtnGhost} ${stBtnSm} ${filtersOpen ? "border-indigo-600 bg-indigo-50 text-indigo-700" : ""}`}>
          Filters {course && <span className={`${stChip} bg-indigo-600 text-white`}>1</span>}
          <span aria-hidden="true">{filtersOpen ? "▴" : "▾"}</span>
        </button>
      </div>

      {filtersOpen && (
        <div className={`${stCard} mt-3 p-4`}>
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wide text-kd-mute">Tag (Course code)</p>
            {course && <button type="button" onClick={() => setCourse("")} className="text-xs font-medium text-indigo-600 hover:underline">Clear</button>}
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {["", ...COURSES.map((c) => c.code)].map((code) => (
              <button
                key={code || "all"}
                type="button"
                onClick={() => setCourse(code)}
                className={`rounded-full border px-3 py-1 text-xs font-semibold ${course === code ? "border-indigo-600 bg-indigo-600 text-white" : "border-kd-line bg-white hover:bg-neutral-50"}`}
              >
                {code ? `#${code}` : "All courses"}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <section className="min-w-0 space-y-4">
          <ErrorBox error={error} />
          {loading && <Spinner />}
          {!loading && topics.length === 0 && <Empty title="No resolved topics match">Try another keyword or course code.</Empty>}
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
                    <ProfileTrigger user={topic.bestAnswer.author} topicId={topic._id}>
                      <Avatar name={topic.bestAnswer.author?.name} size="xs" />
                      <span className="font-semibold">{topic.bestAnswer.author?.name}</span>
                    </ProfileTrigger>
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
