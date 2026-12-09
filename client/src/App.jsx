// This shared app routes CampusConnect authentication, dashboard, and section entries.
import AuthPage from "./shared/AuthPage";
import Dashboard from "./shared/Dashboard";
import CampusAdmin from "./shared/CampusAdmin";
import KhabarDabar from "./sections/khabar-dabar/index";
import StudySection from "./sections/study/index";
import MatesMobility from "./sections/mates-mobility/index";
import { getAuth } from "./shared/authApi";
import BusinessSection from "./sections/business/index.jsx";
import CampusNavigation from "./shared/CampusNavigation";

export default function App() {
  const path = window.location.pathname;
  const auth = getAuth();

  if (path === "/login") return <AuthPage mode="login" />;
  if (path === "/register") return <AuthPage mode="register" />;
  if (path === "/campus-admin") return <><CampusNavigation path={path} /><CampusAdmin /></>;
  if (path.startsWith("/study")) {
    if (!auth.token) {
      window.location.replace("/login");
      return null;
    }
    return <><CampusNavigation path={path} /><StudySection /></>;
  }
  if (path.startsWith("/mates-mobility")) {
    if (!auth.token) {
      window.location.replace("/login");
      return null;
    }
    return <><CampusNavigation path={path} /><MatesMobility /></>;
  }
  if (path === "/business") {
    if (!auth.token) {
      window.location.replace("/login");
      return null;
    }
    const canManageBusiness =
      auth.user?.role === "campus_admin" ||
      (auth.user?.role === "admin" && auth.user?.section === "business");
    return <><CampusNavigation path={path} /><BusinessSection auth={auth} isAdmin={canManageBusiness} /></>;
  }
  if (path.startsWith("/khabar-dabar")) {
    if (!auth.token) {
      window.location.replace("/login");
      return null;
    }
    return <><CampusNavigation path={path} /><KhabarDabar /></>;
  }
  if (!auth.token) {
    window.location.replace("/login");
    return null;
  }
  return <><CampusNavigation path={path} /><Dashboard /></>;
}
