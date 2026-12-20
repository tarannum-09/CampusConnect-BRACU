// This component shows a small coloured label for a business, order or inquiry status.
import { STATUS_COLORS } from "../constants";

export default function StatusBadge({ status }) {
  const color = STATUS_COLORS[status] || "bg-stone-100 text-stone-700";
  return <span className={`inline-block rounded-full px-3 py-1 text-xs font-semibold capitalize ${color}`}>{status}</span>;
}
