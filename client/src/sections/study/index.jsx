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
    <div className="min-h-screen overflow-x-hidden bg-neutral-50 text-kd-ink">
      <header className="sticky top-0 z-10 border-b border-kd-line bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2 sm:gap-3">
            <a href="/dashboard" className="whitespace-nowrap rounded-full border border-kd-line px-2.5 py-1 text-xs font-semibold text-kd-mute hover:text-kd-ink">
              ← Dashboard
            </a>
            <a href="#/" className="whitespace-nowrap text-base font-bold tracking-tight sm:text-lg">
              Study <span className="text-indigo-600">Section</span>
            </a>
          </div>
          <nav className="flex flex-wrap items-center gap-1.5 text-xs font-medium sm:gap-2 sm:text-sm">
            <a href="#/" className="whitespace-nowrap rounded-lg px-2 py-1 hover:bg-neutral-100 sm:px-3 sm:py-1.5">Browse</a>
            <a href="#/resolved" className="whitespace-nowrap rounded-lg px-2 py-1 hover:bg-neutral-100 sm:px-3 sm:py-1.5">Resolved</a>
            <a href="#/resources" className="whitespace-nowrap rounded-lg px-2 py-1 hover:bg-neutral-100 sm:px-3 sm:py-1.5">Resources</a>
            <a href="#/new" className="whitespace-nowrap rounded-full bg-indigo-600 px-3 py-1 font-semibold text-white hover:bg-indigo-700 sm:px-4 sm:py-1.5">+ Post</a>
            <span className="hidden text-xs text-kd-mute md:inline">{auth.user?.name}</span>
            <button type="button" onClick={() => { clearStudyAuth(); window.location.assign("/login"); }} className="whitespace-nowrap rounded-full border border-kd-line px-2.5 py-1 text-xs font-semibold hover:bg-neutral-100 sm:px-3 sm:py-1.5">
              Logout
            </button>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">{page}</main>
    </div>
  );
}
