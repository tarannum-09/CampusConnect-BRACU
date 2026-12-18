// This dashboard gives users four links to the four CampusConnect sections.
import { clearAuth, getAuth } from "./authApi";

const cards = [
  { title: "Khabar Dabar", text: "Pre-order food and collect it at a pillar.", link: "/khabar-dabar", color: "bg-red-50" },
  { title: "Study Section", text: "Ask questions, share answers, and find help.", link: "/study", color: "bg-blue-50" },
  { title: "Mates & Mobility", text: "Find travel, food, roommate, and housemates.", link: "/mates-mobility", color: "bg-amber-50" },
  { title: "Business Section", text: "Discover student businesses and listings.", link: "/business", color: "bg-purple-50" },
];

export default function Dashboard() {
  const auth = getAuth();
  return (
    <main className="mx-auto min-h-screen max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-7 flex items-center justify-between gap-3">
        <div>
          <p className="text-sm text-kd-mute">Welcome</p>
          <h1 className="text-2xl font-bold">{auth.user?.name || "CampusConnect"}</h1>
        </div>
        <button
          className="min-h-10 rounded-full border border-kd-line px-4 font-semibold"
          onClick={() => { clearAuth(); window.location.assign("/login"); }}
        >
          Logout
        </button>
      </div>
      {auth.user?.role === "campus_admin" && (
        <a href="/campus-admin" className="mb-5 block rounded-2xl bg-kd-green-tint p-4 font-semibold text-kd-green-deep">
          Open CampusConnect admin verification
        </a>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        {cards.map((card) => (
          <a key={card.title} href={card.link} className={`min-h-44 rounded-3xl border border-kd-line p-6 ${card.color}`}>
            <h2 className="text-xl font-bold">{card.title}</h2>
            <p className="mt-2 max-w-xs text-sm text-kd-mute">{card.text}</p>
            <span className="mt-5 inline-block rounded-full bg-white px-4 py-2 text-sm font-semibold text-kd-green-deep">Open section</span>
          </a>
        ))}
      </div>
    </main>
  );
}
