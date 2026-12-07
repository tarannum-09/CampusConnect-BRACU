// This helper computes Study Section trust scores and labels from StProfile stats.

// ===== FEATURE: Study Section trust score - START =====
// Maps a 0-100 trust score to its display label.
export function trustLabel(score) {
  if (score >= 80) return "Highly Trusted";
  if (score >= 50) return "Trusted";
  if (score >= 25) return "Building";
  return "New";
}

// Computes a 0-100 trust score and breakdown from a user's Study profile.
export function computeTrust(profile) {
  const stats = profile?.stats || {};
  const avgRating = stats.ratingCount ? stats.ratingTotal / stats.ratingCount : 0;

  const accepted = Math.min(35, (stats.acceptedAnswers || 0) * 2);
  const ratings = stats.ratingCount ? Math.round((avgRating / 5) * 35) : 0;
  const completed = Math.min(30, Math.round((stats.completedRequests || 0) * 1.25));
  const disputes = -2 * (stats.lostDisputes || 0);
  const score = Math.max(0, Math.min(100, accepted + ratings + completed + disputes));

  return {
    score,
    label: trustLabel(score),
    breakdown: [
      { item: "Accepted answers", detail: `${stats.acceptedAnswers || 0} answers marked as best`, points: accepted },
      { item: "Ratings received", detail: `${avgRating.toFixed(1)} average from ${stats.ratingCount || 0} ratings`, points: ratings },
      { item: "Completed requests", detail: `${stats.completedRequests || 0} requests completed`, points: completed },
      { item: "Lost disputes", detail: `${stats.lostDisputes || 0} disputes lost`, points: disputes },
    ],
    avgRating: Number(avgRating.toFixed(1)),
  };
}
// ===== FEATURE: Study Section trust score - END =====
