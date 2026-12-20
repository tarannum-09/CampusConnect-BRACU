// This component shows one error (red) or success (green) message with a close button.
export default function MessageBanner({ error, notice, onClose }) {
  if (!error && !notice) return null;
  const color = error ? "bg-red-50 text-red-800" : "bg-green-50 text-green-800";
  return (
    <div role={error ? "alert" : "status"} className={`mb-4 flex items-start justify-between gap-3 rounded-xl p-3 text-sm ${color}`}>
      <span>{error || notice}</span>
      <button type="button" className="font-bold" onClick={onClose} aria-label="Close message">×</button>
    </div>
  );
}
