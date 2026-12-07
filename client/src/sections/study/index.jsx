// This component mounts the Study Section header shell and hash routes inside CampusConnect.
import { useEffect, useState } from "react";
import { clearStudyAuth, getStudyAuth } from "./api";
import Applicants from "./components/Applicants";
import Browse from "./components/Browse";
import PostTopic from "./components/PostTopic";
import ResolvedLibrary from "./components/ResolvedLibrary";
import Resources from "./components/Resources";
import TopicDetail from "./components/TopicDetail";
import { parseHashRoute } from "./utils";

// Renders the Study Section page matching the current hash route.
export default function StudySection() {
  const [route, setRoute] = useState(() => parseHashRoute(window.location.hash));
  const auth = getStudyAuth();

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHashRoute(window.location.hash));
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  let page = <Browse query={route.query} />;
  if (route.path === "/resolved") page = <ResolvedLibrary />;
  else if (route.path === "/resources") page = <Resources />;
  else if (route.path === "/new") page = <PostTopic />;
  else if (/^\/topics\/[^/]+\/edit$/.test(route.path)) page = <PostTopic id={route.path.split("/")[2]} />;
  else if (/^\/topics\/[^/]+\/applicants$/.test(route.path)) page = <Applicants id={route.path.split("/")[2]} />;
  else if (/^\/topics\/[^/]+$/.test(route.path)) page = <TopicDetail id={route.path.split("/")[2]} />;

  return (
    <div className="min-h-screen bg-neutral-50 text-kd-ink">
      <header className="sticky top-0 z-10 border-b border-kd-line bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <a href="/dashboard" className="rounded-full border border-kd-line px-3 py-1.5 text-xs font-semibold text-kd-mute hover:text-kd-ink">← Dashboard</a>
            <a href="#/" className="text-lg font-bold tracking-tight">Study <span className="text-indigo-600">Section</span></a>
          </div>
          <nav className="flex items-center gap-2 text-sm font-medium">
            <a href="#/" className="rounded-lg px-3 py-1.5 hover:bg-neutral-100">Browse</a>
            <a href="#/resolved" className="rounded-lg px-3 py-1.5 hover:bg-neutral-100">Resolved</a>
            <a href="#/resources" className="rounded-lg px-3 py-1.5 hover:bg-neutral-100">Resources</a>
            <a href="#/new" className="rounded-full bg-indigo-600 px-4 py-1.5 font-semibold text-white hover:bg-indigo-700">+ Post</a>
            <span className="hidden text-xs text-kd-mute sm:inline">{auth.user?.name}</span>
            <button type="button" onClick={() => { clearStudyAuth(); window.location.assign("/login"); }} className="rounded-full border border-kd-line px-3 py-1.5 text-xs font-semibold hover:bg-neutral-100">
              Logout
            </button>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">{page}</main>
    </div>
  );
}
