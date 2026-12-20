// This component shows 1-5 stars. With onChange it becomes a clickable star picker.
export default function StarRating({ value = 0, count, onChange }) {
  const stars = [1, 2, 3, 4, 5];
  return (
    <span className="inline-flex items-center gap-1">
      {stars.map((star) => {
        const filled = star <= Math.round(value);
        const color = filled ? "text-amber-500" : "text-stone-300";
        if (!onChange) return <span key={star} className={color} aria-hidden="true">★</span>;
        return (
          <button key={star} type="button" className={`text-2xl ${color}`} onClick={() => onChange(star)} aria-label={`${star} star`}>★</button>
        );
      })}
      {!onChange && (
        <span className="ml-1 text-xs text-stone-500">
          {Number(value || 0).toFixed(1)}{count !== undefined ? ` (${count})` : ""}
        </span>
      )}
    </span>
  );
}
