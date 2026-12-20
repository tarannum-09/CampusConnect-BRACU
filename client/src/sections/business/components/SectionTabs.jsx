// This component shows the Business Section tab buttons; admins also see "Approvals".
const TABS = [
  { key: "browse", label: "Browse" },
  { key: "cart", label: "Cart" },
  { key: "my-orders", label: "My Orders" },
  { key: "inquiries", label: "Inquiries" },
  { key: "my-business", label: "My Business" },
  { key: "business-orders", label: "Business Orders" },
  { key: "analytics", label: "Analytics" },
];

export default function SectionTabs({ tab, onChange, isAdmin, cartCount }) {
  const tabs = isAdmin ? [...TABS, { key: "approvals", label: "Approvals" }] : TABS;
  return (
    <nav className="mb-5 flex gap-2 overflow-x-auto pb-1" aria-label="Business Section">
      {tabs.map((item) => (
        <button
          key={item.key}
          type="button"
          onClick={() => onChange(item.key)}
          className={`min-h-10 shrink-0 rounded-full px-4 text-sm font-semibold ${tab === item.key ? "bg-purple-700 text-white" : "bg-purple-50 text-purple-900"}`}
        >
          {item.label}{item.key === "cart" && cartCount > 0 ? ` (${cartCount})` : ""}
        </button>
      ))}
    </nav>
  );
}
