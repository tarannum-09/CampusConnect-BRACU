// This file holds Mates & Mobility categories, Dhaka area coordinates, and matching helpers.
// ===== FEATURE: MM constants, areas, and match scoring - START =====
export const MM_CATEGORIES = ["Transport", "Restaurant", "Roommate", "Housemate"];
export const MM_STATUSES = ["Open", "Full", "Closed", "Completed", "Removed"];
export const MM_GENDERS = ["Any", "Male", "Female"];
export const MM_REPORT_REASONS = ["Spam or fake post", "Harassment or unsafe behavior", "Inappropriate content", "No-show or scam", "Other"];

export const MM_AREAS = [
  { name: "BRACU Merul Badda", lat: 23.7726, lng: 90.4253 },
  { name: "Badda", lat: 23.7805, lng: 90.4267 },
  { name: "Rampura", lat: 23.7618, lng: 90.4203 },
  { name: "Aftabnagar", lat: 23.7652, lng: 90.4337 },
  { name: "Gulshan", lat: 23.7925, lng: 90.4078 },
  { name: "Banani", lat: 23.7937, lng: 90.4066 },
  { name: "Mohakhali", lat: 23.7776, lng: 90.4054 },
  { name: "Bashundhara R/A", lat: 23.8191, lng: 90.4526 },
  { name: "Khilgaon", lat: 23.7566, lng: 90.4281 },
  { name: "Dhanmondi", lat: 23.7461, lng: 90.3742 },
  { name: "Mirpur", lat: 23.8223, lng: 90.3654 },
  { name: "Uttara", lat: 23.8759, lng: 90.3795 },
  { name: "Farmgate", lat: 23.7561, lng: 90.3872 },
  { name: "Motijheel", lat: 23.733, lng: 90.4172 },
  { name: "TARC Savar", lat: 23.8886, lng: 90.2669 },
];

// This function looks up coordinates for a known campus or Dhaka area name.
export function findAreaCoords(areaName) {
  if (!areaName) return null;
  const clean = String(areaName).trim().toLowerCase();
  return MM_AREAS.find((item) => item.name.toLowerCase() === clean) || null;
}

// This function computes the Haversine distance in kilometers between two coordinates.
export function kmBetween(lat1, lng1, lat2, lng2) {
  if (![lat1, lng1, lat2, lng2].every((v) => Number.isFinite(Number(v)))) return null;
  const toRad = (deg) => (Number(deg) * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10;
}

// This function calculates a plain rule-based match score (0-100) without AI.
export function computeMatchScore(profile, post) {
  if (!profile) return { score: 50, reasons: ["Complete your MM profile for exact match scoring"] };
  let score = 0;
  const reasons = [];

  if (profile.preferredArea && post.area && profile.preferredArea.toLowerCase() === post.area.toLowerCase()) {
    score += 30;
    reasons.push("Same area (+30)");
  } else {
    score += 10;
  }

  if (post.category === "Roommate") {
    score += 25;
    reasons.push("TARC room (+25)");
  } else if (Number.isFinite(Number(profile.maxBudget)) && Number(profile.maxBudget) > 0) {
    if (Number(post.budget || 0) <= Number(profile.maxBudget)) {
      score += 25;
      reasons.push("Within budget (+25)");
    }
  } else {
    score += 15;
  }

  if (post.genderPreference === "Any" || !profile.gender || profile.gender === post.genderPreference) {
    score += 15;
    reasons.push("Gender preference fits (+15)");
  }

  if (!post.department || (profile.department && profile.department.toLowerCase() === post.department.toLowerCase())) {
    score += 10;
    reasons.push("Department fits (+10)");
  }

  if (profile.preferredTime && post.eventTime && profile.preferredTime.slice(0, 2) === post.eventTime.slice(0, 2)) {
    score += 10;
    reasons.push("Time aligns (+10)");
  } else {
    score += 5;
  }

  const habitMatch =
    !post.habits?.smoking ||
    !profile.habits?.smoking ||
    post.habits.smoking === "Any" ||
    post.habits.smoking === profile.habits.smoking;
  if (habitMatch) {
    score += 10;
    reasons.push("Habits align (+10)");
  }

  return { score: Math.min(100, score), reasons };
}
// ===== FEATURE: MM constants, areas, and match scoring - END =====
