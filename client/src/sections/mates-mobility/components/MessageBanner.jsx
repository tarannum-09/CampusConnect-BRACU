// This component renders an error or status banner for Mates & Mobility screens.
export default function MessageBanner({ tone = "error", text, onClear }) {
  if (!text) return null;
  const style = tone === "error" ? "bg-red-50 text-kd-red-deep border-red-200" : "bg-kd-green-tint text-kd-green-deep border-emerald-200";
  return (
    <div role={tone === "error" ? "alert" : "status"} className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm ${style}`}>
      <span>{text}</span>
      {onClear && (
        <button type="button" onClick={onClear} className="font-semibold underline">
          Dismiss
        </button>
      )}
    </div>
  );
}
