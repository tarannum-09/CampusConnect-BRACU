// This dashboard gives users four links to the four CampusConnect sections.
import { getAuth } from "./authApi";
import khabarDabarLogo from "../assets/logo.png";

const cards = [
  { title: "Khabar Dabar", text: "Pre-order food and collect it at a pillar.", link: "/khabar-dabar", color: "bg-red-50", icon: "food" },
  { title: "Study Section", text: "Ask questions, share answers, and find help.", link: "/study", color: "bg-blue-50", icon: "study" },
  { title: "Mates & Mobility", text: "Find rides, food, rooms, and housemates.", link: "/mates-mobility", color: "bg-amber-50", icon: "mates" },
  { title: "Business Section", text: "Discover student businesses and listings.", link: "/business", color: "bg-purple-50", icon: "business" },
];

function SectionIcon({ name }) {
  if (name === "food") {
    return (
      <span className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-white/80 shadow-sm">
        <img src={khabarDabarLogo} alt="Khabar Dabar logo" className="h-full w-full object-contain" />
      </span>
    );
  }

  const paths = {
    food: (
      <>
        <circle cx="12" cy="12" r="7.5" />
        <circle cx="12" cy="12" r="3.5" />
        <path d="M3.5 4.5v6M1.5 7h4M4.5 10.5v9M20 4.5v15M20 4.5c-2 2-2 5 0 7" />
      </>
    ),
    study: (
      <>
        <path d="M12 6.5c-2.2-1.8-5.2-2.2-8-1.5v13c2.8-.7 5.8-.3 8 1.5 2.2-1.8 5.2-2.2 8-1.5V5c-2.8-.7-5.8-.3-8 1.5Z" />
        <path d="M12 6.5v13M7 9h2M7 12h2M15 9h2M15 12h2" />
      </>
    ),
    mates: (
      <>
        <circle cx="9" cy="8" r="3" />
        <path d="M3.5 19v-1.5a5.5 5.5 0 0 1 11 0V19h-11Z" />
        <path d="M16 5.5a3 3 0 0 1 0 5.8M17 14a5 5 0 0 1 3.5 4.8V19H17" />
      </>
    ),
    business: (
      <>
        <path d="M4 10v9h16v-9M3 10l2-6h14l2 6" />
        <path d="M3 10a2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0 5 0M9 19v-5h6v5" />
      </>
    ),
  };

  return (
    <span aria-hidden="true" className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white/80 text-kd-green-deep shadow-sm">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6">
        {paths[name]}
      </svg>
    </span>
  );
}

export default function Dashboard() {
  const auth = getAuth();
  const name = auth.user?.name || "CampusConnect";
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
  const roleLabel = auth.user?.role === "campus_admin"
    ? "Campus administrator"
    : auth.user?.role === "admin"
      ? "Section administrator"
      : auth.user?.role === "student" || auth.user?.role === "user"
        ? "Student"
        : "";
  const profileDetails = [auth.user?.email, roleLabel].filter(Boolean).join(" · ");
  const visibleCards = auth.user?.role === "admin"
    ? cards.filter((card) => card.link === `/${auth.user.section}`)
    : cards;

  return (
    <main className="mx-auto min-h-screen max-w-6xl px-4 py-8 sm:px-6">
      <section className="mb-7 flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-kd-line bg-white p-5 shadow-sm sm:p-6">
        <div className="flex min-w-0 items-center gap-4">
          <span aria-hidden="true" className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-kd-green-tint text-lg font-bold text-kd-green-deep">
            {initials || "CC"}
          </span>
          <div className="min-w-0">
            <p className="text-sm font-medium text-kd-mute">Welcome back</p>
            <h1 className="truncate text-2xl font-bold">{name}</h1>
            {profileDetails && <p className="mt-1 truncate text-sm text-kd-mute">{profileDetails}</p>}
          </div>
        </div>
      </section>
      {auth.user?.role === "campus_admin" && (
        <a href="/campus-admin" className="mb-5 block rounded-2xl bg-kd-green-tint p-4 font-semibold text-kd-green-deep">
          Open CampusConnect admin verification
        </a>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        {visibleCards.map((card) => (
          <a key={card.title} href={card.link} className={`group flex min-h-48 flex-col rounded-3xl border border-kd-line p-5 transition duration-200 hover:-translate-y-1 hover:shadow-lg focus-visible:ring-2 focus-visible:ring-kd-green-deep sm:p-6 ${card.color}`}>
            <div className="mb-3 flex items-center gap-3">
              <SectionIcon name={card.icon} />
              <h2 className="text-xl font-bold">{card.title}</h2>
            </div>
            <p className="mb-5 min-h-10 max-w-xs text-sm leading-5 text-kd-mute">{card.text}</p>
            <span className="mt-auto inline-flex min-h-8 items-center gap-2 self-start rounded-full bg-white/70 px-3 py-1 text-xs font-medium text-kd-green-deep">
              Open section <span aria-hidden="true" className="transition-transform group-hover:translate-x-1">→</span>
            </span>
          </a>
        ))}
      </div>
    </main>
  );
}
