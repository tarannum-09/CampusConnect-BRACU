// This shared app routes CampusConnect authentication, dashboard, and section entries.
import AuthPage from "./shared/AuthPage";
import Dashboard from "./shared/Dashboard";
import CampusAdmin from "./shared/CampusAdmin";
import KhabarDabar from "./sections/khabar-dabar/index";
import StudySection from "./sections/study/index";
import MatesMobility from "./sections/mates-mobility/index";
import { getAuth } from "./shared/authApi";
import BusinessSection from "./sections/business/index.jsx";

export default function App() {
  const path = window.location.pathname;
  const auth = getAuth();

  if (path === "/login") return <AuthPage mode="login" />;
  if (path === "/register") return <AuthPage mode="register" />;
  if (path === "/campus-admin") return <CampusAdmin />;
  if (path.startsWith("/study")) {
    if (!auth.token) {
      window.location.replace("/login");
      return null;
    }
    return <StudySection />;
  }
  if (path.startsWith("/mates-mobility")) {
    if (!auth.token) {
      window.location.replace("/login");
      return null;
    }
    return <MatesMobility />;
  }
  if (path === "/business") {
    if (!auth.token) {
      window.location.replace("/login");
      return null;
    }
    return <BusinessSection auth={auth} />;
  }
  if (path.startsWith("/khabar-dabar")) {
    if (!auth.token) {
      window.location.replace("/login");
      return null;
    }
    return <KhabarDabar />;
  }
  if (!auth.token) {
    window.location.replace("/login");
    return null;
  }
  return <Dashboard />;
}
