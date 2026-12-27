// This screen renders the Study Section topic browse, collapsible dropdown filters, bookmarks, and my-topics views.
import { useEffect, useState } from "react";
import { studyApi } from "../api";
import { STATUSES, splitList, stBtnGhost, stBtnSm, stChip, studyHref } from "../utils";
import ApplyModal from "./ApplyModal";
import BrowseFilters from "./BrowseFilters";
import BrowseSearchBar from "./BrowseSearchBar";
import ConsultationFilterPanel from "./ConsultationFilterPanel";
import MyTrustCard from "./MyTrustCard";
import PostCta from "./PostCta";
import { Breadcrumb, Empty, ErrorBox, Notice, Spinner } from "./shared";
import StudyTabs from "./StudyTabs";
import TopicCard from "./TopicCard";

const TAB_INFO = {
  all: { title: "Study Section", sub: "Ask, answer and get help across your courses." },
  bookmarks: { title: "Bookmarks", sub: "Topics you saved to come back to." },
  mine: { title: "My topics", sub: "Topics you posted and topics where you were accepted to help." },
};

// Loads the active tab's topics using plain if branches.
function fetchTabTopics(tab, params) {
  if (tab === "bookmarks") return studyApi.bookmarks().then((r) => ({ topics: r.bookmarks, total: r.total, pages: 1 }));
  if (tab === "mine") return studyApi.myTopics({ status: params.statuses }).then((r) => ({ topics: r.topics, total: r.total, pages: 1 }));
  return studyApi.topics({ q: params.q, type: params.type, status: params.statuses, course: params.courses, category: params.categories, tag: params.tag, consultation: params.consultation, sort: params.sort, page: params.page, limit: 10 });
}

// Displays Study Section topics with collapsible filter and consultation meeting dropdowns.
export default function Browse({ query }) {
  const tab = TAB_INFO[query.get("tab")] ? query.get("tab") : "all";
  const q = query.get("q") || "";
  const type = query.get("type") || "";
  const statuses = splitList(query.get("status"));
  const courses = splitList(query.get("course"));
  const categories = splitList(query.get("category"));
  const tag = query.get("tag") || "";
  const consultation = query.get("consultation") || "";
  const sort = query.get("sort") || "newest";
  const page = Math.max(1, Number(query.get("page")) || 1);

  const [search, setSearch] = useState(q);
  const [data, setData] = useState({ topics: [], total: 0, pages: 1 });
  const [statusCounts, setStatusCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [applyTo, setApplyTo] = useState(null);
  const [openDropdown, setOpenDropdown] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => { setSearch(q); }, [q]);

  // Updates hash query parameters for filters, sort, and page.
  function update(changes, keepPage = false) {
    const next = new URLSearchParams(query);
    Object.entries(changes).forEach(([key, value]) => {
      const text = Array.isArray(value) ? value.join(",") : value;
      if (text === "" || text === undefined || text === null) next.delete(key);
      else next.set(key, text);
    });
    if (!keepPage) next.delete("page");
    window.location.hash = studyHref("/", next);
  }

  useEffect(() => {
    if (search === q) return;
    const timer = setTimeout(() => update({ q: search.trim() }), 350);
    return () => clearTimeout(timer);
  }, [search]);

  const queryKey = query.toString();
  useEffect(() => {
    let live = true;
    setLoading(true);
    setError(null);
    fetchTabTopics(tab, { q, type, statuses, courses, categories, tag, consultation, sort, page })
      .then((r) => { if (live) setData(r); }).catch((e) => { if (live) setError(e); }).finally(() => { if (live) setLoading(false); });
    if (tab === "all") {
      Promise.all(STATUSES.map((s) => studyApi.topics({ q, type, course: courses, category: categories, tag, consultation, status: s, limit: 1 }).then((r) => [s, r.total])))
        .then((pairs) => { if (live) setStatusCounts(Object.fromEntries(pairs)); }).catch(() => {});
    }
    return () => { live = false; };
  }, [queryKey, refreshKey]);

  // Toggles bookmark state on a topic card.
  async function onBookmark(topic) {
    try {
      const res = await studyApi.toggleBookmark(topic._id);
      setData((prev) => {
        const drop = tab === "bookmarks" && !res.bookmarked;
        const topics = drop ? prev.topics.filter((t) => t._id !== topic._id) : prev.topics.map((t) => (t._id === topic._id ? { ...t, isBookmarked: res.bookmarked } : t));
        return { ...prev, topics, total: drop ? prev.total - 1 : prev.total };
      });
      setRefreshKey((k) => k + 1);
    } catch (err) { setError(err); }
  }

  const filterCount = (type ? 1 : 0) + statuses.length + categories.length + courses.length + (tag ? 1 : 0);
  const meetingCount = consultation ? 1 : 0;
  const info = TAB_INFO[tab];
  const toggleMenu = (name) => setOpenDropdown((cur) => (cur === name ? "" : name));

  return (
    <div>
      <Breadcrumb items={[{ label: "Study", to: "#/" }, { label: tab === "all" ? "Topics" : info.title }]} />
      <h1 className="text-3xl font-bold tracking-tight">{info.title}</h1>
      <p className="mt-1 text-sm text-kd-mute">{info.sub}</p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
        <section className="min-w-0">
          <StudyTabs active={tab} refreshKey={refreshKey} />
          {tab === "all" && (
            <>
              <BrowseSearchBar search={search} onSearchChange={setSearch} sort={sort} q={q} loading={loading} shown={data.topics.length} total={data.total} onSortChange={(v) => update({ sort: v })} />
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" onClick={() => toggleMenu("filters")} aria-expanded={openDropdown === "filters"} className={`${stBtnGhost} ${stBtnSm} ${openDropdown === "filters" ? "border-indigo-600 bg-indigo-50 text-indigo-700" : ""}`}>
                  Filters {filterCount > 0 && <span className={`${stChip} bg-indigo-600 text-white`}>{filterCount}</span>}
                  <span aria-hidden="true">{openDropdown === "filters" ? "▴" : "▾"}</span>
                </button>
                <button type="button" onClick={() => toggleMenu("meeting")} aria-expanded={openDropdown === "meeting"} className={`${stBtnGhost} ${stBtnSm} ${openDropdown === "meeting" ? "border-indigo-600 bg-indigo-50 text-indigo-700" : ""}`}>
                  Consultation meeting {meetingCount > 0 && <span className={`${stChip} bg-emerald-600 text-white`}>{meetingCount}</span>}
                  <span aria-hidden="true">{openDropdown === "meeting" ? "▴" : "▾"}</span>
                </button>
              </div>
              {openDropdown === "filters" && (
                <div className="mt-3">
                  <BrowseFilters type={type} statuses={statuses} courses={courses} categories={categories} statusCounts={statusCounts} onUpdate={update} />
                </div>
              )}
              {openDropdown === "meeting" && (
                <div className="mt-3">
                  <ConsultationFilterPanel consultation={consultation} onUpdate={update} />
                </div>
              )}
            </>
          )}
          {notice && <Notice className="mt-4">{notice} <button type="button" onClick={() => setNotice(null)} className="ml-1 font-semibold underline">Dismiss</button></Notice>}
          <ErrorBox error={error} className="mt-4" />
          <div className="mt-4 space-y-4">
            {loading && <Spinner />}
            {!loading && data.topics.length === 0 && (
              <Empty title="No topics found">
                {filterCount > 0 || meetingCount > 0 || q ? "Try clearing a filter." : "Post the first topic."}
              </Empty>
            )}
            {!loading && data.topics.map((t) => <TopicCard key={t._id} topic={t} onBookmark={onBookmark} onApply={setApplyTo} />)}
          </div>
          {tab === "all" && data.pages > 1 && (
            <div className="mt-6 flex items-center justify-center gap-3 text-sm">
              <button type="button" disabled={page <= 1} onClick={() => update({ page: page - 1 }, true)} className={`${stBtnGhost} ${stBtnSm}`}>Previous</button>
              <span className="text-kd-mute">Page {page} of {data.pages}</span>
              <button type="button" disabled={page >= data.pages} onClick={() => update({ page: page + 1 }, true)} className={`${stBtnGhost} ${stBtnSm}`}>Next</button>
            </div>
          )}
        </section>

        <aside className="space-y-4"><PostCta /><MyTrustCard /></aside>
      </div>

      {applyTo && <ApplyModal topic={applyTo} onClose={() => setApplyTo(null)} onApplied={(msg) => { setApplyTo(null); setNotice(`${msg}. The poster can now accept one helper.`); }} />}
    </div>
  );
}
