// This component mounts the Study Section header shell and hash routes inside CampusConnect.
import { useEffect, useState } from "react";
import Applicants from "./components/Applicants";
import BookingSessions from "./components/BookingSessions";
import Browse from "./components/Browse";
import Consultations from "./components/Consultations";
import Disputes from "./components/Disputes";
import Notifications from "./components/Notifications";
import PostTopic from "./components/PostTopic";
import ResolvedLibrary from "./components/ResolvedLibrary";
import Resources from "./components/Resources";
import TopicDetail from "./components/TopicDetail";
import WalletLedger from "./components/WalletLedger";
import { parseHashRoute } from "./utils";

// Renders the Study Section page matching the current hash route.
export default function StudySection() {
  const [route, setRoute] = useState(() => parseHashRoute(window.location.hash));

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
  else if (route.path === "/wallet") page = <WalletLedger />;
  else if (route.path === "/consultations") page = <Consultations />;
  else if (route.path === "/bookings") page = <BookingSessions />;
  else if (route.path === "/disputes") page = <Disputes />;
  else if (route.path === "/notifications") page = <Notifications />;
  else if (route.path === "/new") page = <PostTopic />;
  else if (/^\/topics\/[^/]+\/edit$/.test(route.path)) page = <PostTopic id={route.path.split("/")[2]} />;
  else if (/^\/topics\/[^/]+\/applicants$/.test(route.path)) page = <Applicants id={route.path.split("/")[2]} />;
  else if (/^\/topics\/[^/]+$/.test(route.path)) page = <TopicDetail id={route.path.split("/")[2]} paymentResult={route.query.get("payment")} />;

  return (
    <div className="min-h-screen overflow-x-hidden bg-neutral-50 text-kd-ink">
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">{page}</main>
    </div>
  );
}
