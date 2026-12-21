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

// This function converts "HH:MM" time text into minutes from midnight.
function toMinutes(timeText) {
  if (!timeText || !/^\d{2}:\d{2}/.test(String(timeText))) return null;
  const [hh, mm] = String(timeText).slice(0, 5).split(":").map(Number);
  return Number.isFinite(hh) && Number.isFinite(mm) ? hh * 60 + mm : null;
}

// This function calculates a plain rule-based match score (0-100) without AI.
export function computeMatchScore(profile, post) {
  if (!profile) return { score: 0, reasons: ["Save your Profile tab to calculate match score"] };
  let score = 0;
  const reasons = [];

  // 1. Area match (25 pts): exact area = 25, within 4 km = 12.
  const userCoords = findAreaCoords(profile.preferredArea);
  const sameArea =
    profile.preferredArea &&
    post.area &&
    profile.preferredArea.trim().toLowerCase() === post.area.trim().toLowerCase();
  const km = userCoords ? kmBetween(userCoords.lat, userCoords.lng, post.lat, post.lng) : null;
  if (sameArea) {
    score += 25;
    reasons.push("Same area (+25)");
  } else if (km !== null && km <= 4) {
    score += 12;
    reasons.push("Nearby area (+12)");
  }

  // 2. Time match (15 pts): within 60 min = 15, within 180 min = 7.
  const userMin = toMinutes(profile.preferredTime);
  const postMin = toMinutes(post.eventTime);
  if (userMin !== null && postMin !== null) {
    const diff = Math.abs(userMin - postMin);
    if (diff <= 60) {
      score += 15;
      reasons.push("Time aligns (+15)");
    } else if (diff <= 180) {
      score += 7;
      reasons.push("Close time (+7)");
    }
  }

  // 3. Budget match (20 pts): TARC Roommate has no budget = 20; otherwise compare against maxBudget.
  if (post.category === "Roommate") {
    score += 20;
    reasons.push("TARC room (+20)");
  } else if (Number.isFinite(Number(profile.maxBudget)) && Number(profile.maxBudget) > 0) {
    const postBudget = Number(post.budget || 0);
    const maxBudget = Number(profile.maxBudget);
    if (postBudget <= maxBudget) {
      score += 20;
      reasons.push("Within budget (+20)");
    } else if (postBudget <= maxBudget * 1.2) {
      score += 8;
      reasons.push("Near budget (+8)");
    }
  }

  // 4. Gender preference (15 pts).
  if (post.genderPreference === "Any" || (profile.gender && profile.gender === post.genderPreference)) {
    score += 15;
    reasons.push("Gender fits (+15)");
  }

  // 5. Department preference (10 pts).
  if (!post.department || (profile.department && profile.department.trim().toLowerCase() === post.department.trim().toLowerCase())) {
    score += 10;
    reasons.push("Department fits (+10)");
  }

  // 6. Habits alignment (15 pts total: smoking 5, sleepSchedule 5, cleanliness 5).
  let habitScore = 0;
  if (!post.habits?.smoking || post.habits.smoking === "Any" || post.habits.smoking === profile.habits?.smoking) {
    habitScore += 5;
  }
  if (!post.habits?.sleepSchedule || post.habits.sleepSchedule === "Flexible" || post.habits.sleepSchedule === profile.habits?.sleepSchedule) {
    habitScore += 5;
  }
  if (!post.habits?.cleanliness || post.habits.cleanliness === "Moderate" || post.habits.cleanliness === profile.habits?.cleanliness) {
    habitScore += 5;
  }
  if (habitScore > 0) {
    score += habitScore;
    reasons.push(`Habits align (+${habitScore})`);
  }

  return { score: Math.min(100, score), reasons };
}
// ===== FEATURE: MM constants, areas, and match scoring - END =====
