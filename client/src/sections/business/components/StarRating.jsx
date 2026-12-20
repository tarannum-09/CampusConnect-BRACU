// This component shows a rating. With count: compact "★ 4.3 (12)". Without count: five stars.
// With onChange it becomes a clickable star picker.
export default function StarRating({ value = 0, count, onChange }) {
  const stars = [1, 2, 3, 4, 5];

  if (onChange) {
    return (
      <span className="inline-flex items-center gap-1">
        {stars.map((star) => (
          <button key={star} type="button" className={`text-2xl ${star <= value ? "text-[#d4892f]" : "text-stone-300"}`} onClick={() => onChange(star)} aria-label={`${star} star`}>★</button>
        ))}
      </span>
    );
  }

  if (count === undefined) {
    return (
      <span className="inline-flex text-sm" aria-label={`${value} out of 5`}>
        {stars.map((star) => <span key={star} className={star <= Math.round(value) ? "text-[#d4892f]" : "text-stone-300"}>★</span>)}
      </span>
    );
  }

  if (!count) return <span className="text-xs text-stone-400">New · no reviews yet</span>;
  return (
    <span className="inline-flex items-center gap-1 text-xs text-stone-600">
      <span className="text-[#d4892f]" aria-hidden="true">★</span>
      {Number(value || 0).toFixed(1)}
      <span className="text-stone-400">({count})</span>
    </span>
  );
}
