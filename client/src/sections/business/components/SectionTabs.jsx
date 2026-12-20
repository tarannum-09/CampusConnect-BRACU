// This component shows the Business Section tabs as a quiet underlined menu; admins also see "Approvals".
const TABS = [
  { key: "browse", label: "Discover" },
  { key: "cart", label: "Cart" },
  { key: "my-orders", label: "My orders" },
  { key: "inquiries", label: "Messages" },
  { key: "my-business", label: "My shop" },
  { key: "business-orders", label: "Shop orders" },
  { key: "analytics", label: "Insights" },
];

export default function SectionTabs({ tab, onChange, isAdmin, cartCount }) {
  const tabs = isAdmin ? [...TABS, { key: "approvals", label: "Approvals" }] : TABS;
  return (
    <nav className="mb-6 flex gap-6 overflow-x-auto border-b border-stone-200" aria-label="Business Section">
      {tabs.map((item) => {
        const active = tab === item.key;
        return (
          <button
            key={item.key}
            type="button"
            onClick={() => onChange(item.key)}
            className={`-mb-px shrink-0 border-b-2 pb-3 text-sm ${active ? "border-stone-900 font-semibold text-stone-900" : "border-transparent text-stone-500 hover:text-stone-800"}`}
          >
            {item.label}
            {item.key === "cart" && cartCount > 0 && (
              <span className="ml-1.5 rounded-full bg-[#b5482f] px-1.5 py-0.5 text-xs text-white">{cartCount}</span>
            )}
          </button>
        );
      })}
    </nav>
  );
}
