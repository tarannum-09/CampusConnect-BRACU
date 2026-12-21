// This component shows one error (red) or success (green) message with a close button.
export default function MessageBanner({ error, notice, onClose }) {
  if (!error && !notice) return null;
  const color = error ? "bg-red-50 text-red-800" : "bg-[#eef3e8] text-[#3f5a2e]";
  return (
    <div role={error ? "alert" : "status"} className={`mb-5 flex items-start justify-between gap-3 rounded-2xl px-4 py-3 text-sm ${color}`}>
      <span>{error || notice}</span>
      <button type="button" className="text-lg leading-none" onClick={onClose} aria-label="Close message">×</button>
    </div>
  );
}
