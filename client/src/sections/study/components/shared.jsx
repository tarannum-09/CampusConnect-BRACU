// This file provides small shared Study Section chips, avatars, alerts, and switches.
import { initials, stCard, stChip, taka, trustLabel } from "../utils";

const STATUS_STYLES = {
  Open: "bg-emerald-50 text-emerald-700",
  "In progress": "bg-blue-50 text-blue-700",
  Assigned: "bg-amber-50 text-amber-800",
  Funded: "bg-sky-50 text-sky-700",
  Delivered: "bg-indigo-50 text-indigo-700",
  Completed: "bg-violet-50 text-violet-700",
  Disputed: "bg-red-50 text-red-700",
  Refunded: "bg-orange-50 text-orange-800",
  Resolved: "bg-violet-50 text-violet-700",
  Closed: "bg-gray-100 text-gray-600",
};

const TRUST_STYLES = {
  "Highly Trusted": "bg-emerald-50 text-emerald-700",
  Trusted: "bg-blue-50 text-blue-700",
  Building: "bg-amber-50 text-amber-800",
  New: "bg-gray-100 text-gray-600",
};

const AVATAR_COLORS = ["bg-indigo-600", "bg-emerald-600", "bg-orange-500", "bg-pink-600", "bg-violet-600", "bg-sky-600"];

// Renders a dark course badge.
export function CourseChip({ code, className = "" }) {
  return <span className={`${stChip} bg-kd-ink text-white ${className}`}>{code}</span>;
}

// Renders a topic status pill.
export function StatusPill({ status }) {
  return (
    <span className={`${stChip} ${STATUS_STYLES[status] || STATUS_STYLES.Closed}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}

// Renders an Unpaid or Paid budget/agreed-price badge.
export function TypePill({ type, budget, agreedPrice }) {
  if (type === "Paid") {
    const label = agreedPrice > 0 ? `Paid · ${taka(agreedPrice)} agreed` : `Paid · ${taka(budget)}`;
    return <span className={`${stChip} border border-amber-300 bg-amber-50 text-amber-800`}>{label}</span>;
  }
  return <span className={`${stChip} bg-gray-100 text-gray-600`}>Unpaid</span>;
}

// Renders a trust score and label pill.
export function TrustPill({ score, label }) {
  const text = label || trustLabel(score || 0);
  return (
    <span className={`${stChip} ${TRUST_STYLES[text] || TRUST_STYLES.New}`}>
      <span className="rounded-full bg-white/80 px-1.5 text-[10px] leading-4 tabular-nums">{score ?? 0}</span>
      {text}
    </span>
  );
}

// Renders topic urgency text.
export function UrgencyTag({ urgency }) {
  if (!urgency) return null;
  const urgent = urgency === "Urgent";
  return <span className={`inline-flex items-center gap-1 text-xs ${urgent ? "font-medium text-red-600" : "text-kd-mute"}`}>{urgency}</span>;
}

// Renders a circular user avatar from initials.
export function Avatar({ name, size = "sm" }) {
  const anon = !name || name === "Anonymous";
  const color = anon ? "bg-gray-500" : AVATAR_COLORS[[...name].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % AVATAR_COLORS.length];
  const dims = { xs: "h-5 w-5 text-[9px]", sm: "h-7 w-7 text-[10px]", md: "h-10 w-10 text-sm", lg: "h-12 w-12 text-base" }[size];
  return <span className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white ${color} ${dims}`}>{anon ? "?" : initials(name)}</span>;
}

// Renders a loading indicator.
export function Spinner({ label = "Loading…" }) {
  return <div className="py-12 text-center text-sm text-kd-mute">{label}</div>;
}

// Renders an error alert box.
export function ErrorBox({ error, className = "" }) {
  if (!error) return null;
  return (
    <div role="alert" className={`rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700 ${className}`}>
      {typeof error === "string" ? error : error.message}
    </div>
  );
}

// Renders a status notice box.
export function Notice({ children, className = "" }) {
  return <div role="status" className={`rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800 ${className}`}>{children}</div>;
}

// Renders an empty-state card.
export function Empty({ title, children }) {
  return (
    <div className={`${stCard} px-6 py-12 text-center`}>
      <p className="font-semibold">{title}</p>
      {children && <div className="mt-1 text-sm text-kd-mute">{children}</div>}
    </div>
  );
}

// Renders breadcrumb navigation links.
export function Breadcrumb({ items }) {
  return (
    <nav className="mb-1 flex flex-wrap items-center gap-1.5 text-sm text-kd-mute">
      {items.map((item, idx) => (
        <span key={idx} className="flex items-center gap-1.5">
          {idx > 0 && <span>/</span>}
          {item.to ? <a href={item.to} className="hover:text-kd-ink">{item.label}</a> : <span className="font-medium text-kd-ink">{item.label}</span>}
        </span>
      ))}
    </nav>
  );
}

// Renders a 0-100 progress bar for trust scores.
export function TrustBar({ score, color = "bg-indigo-600", className = "" }) {
  return (
    <div className={`h-2 w-full rounded-full bg-gray-100 ${className}`}>
      <div className={`h-2 rounded-full ${color}`} style={{ width: `${Math.max(0, Math.min(100, score || 0))}%` }} />
    </div>
  );
}

// Renders an accessible toggle switch.
export function Toggle({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 shrink-0 rounded-full transition ${checked ? "bg-indigo-600" : "bg-gray-300"}`}
    >
      <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${checked ? "left-[22px]" : "left-0.5"}`} />
    </button>
  );
}
