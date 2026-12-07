// This shared app routes CampusConnect authentication, dashboard, and section entries.
import AuthPage from "./shared/AuthPage";
import Dashboard from "./shared/Dashboard";
import CampusAdmin from "./shared/CampusAdmin";
import KhabarDabar from "./sections/khabar-dabar/index";
import MatesMobility from "./sections/mates-mobility/index";
import { getAuth } from "./shared/authApi";
import BusinessSection from "./sections/business/index.jsx";

function SectionPlaceholder({ name }) {
  return (
    <main className="mx-auto max-w-xl px-4 py-16 text-center">
      <h1 className="text-2xl font-bold">{name}</h1>
      <p className="mt-2 text-kd-mute">This section is not implemented yet.</p>
      <a className="mt-5 inline-block rounded-full bg-kd-green-deep px-5 py-3 font-semibold text-white" href="/dashboard">Back to dashboard</a>
    </main>
  );
}

export default function App() {
  const path = window.location.pathname;
  const auth = getAuth();

  if (path === "/login") return <AuthPage mode="login" />;
  if (path === "/register") return <AuthPage mode="register" />;
  if (path === "/campus-admin") return <CampusAdmin />;
  if (path === "/study") return <SectionPlaceholder name="Study Section" />;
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
