// This file stores Mates & Mobility UI constants, area coordinates, and Google Maps link helpers.
export const CATEGORIES = ["Transport", "Restaurant", "Roommate", "Housemate"];
export const GENDERS = ["Any", "Male", "Female"];
export const SMOKING_OPTIONS = ["Any", "Non-smoker", "Smoker"];
export const SLEEP_OPTIONS = ["Flexible", "Early bird", "Night owl"];
export const CLEAN_OPTIONS = ["Moderate", "Very tidy", "Relaxed"];
export const REPORT_REASONS = [
  "Spam or fake post",
  "Harassment or unsafe behavior",
  "Inappropriate content",
  "No-show or scam",
  "Other",
];

export const CATEGORY_STYLE = {
  Transport: "bg-blue-50 text-blue-800 border-blue-200",
  Restaurant: "bg-amber-50 text-amber-900 border-amber-200",
  Roommate: "bg-emerald-50 text-emerald-900 border-emerald-200",
  Housemate: "bg-purple-50 text-purple-900 border-purple-200",
};

export const STATUS_STYLE = {
  Open: "bg-kd-green-tint text-kd-green-deep",
  Full: "bg-amber-50 text-amber-900",
  Closed: "bg-neutral-100 text-kd-mute",
  Completed: "bg-blue-50 text-blue-800",
};

// This function builds a Google Maps search URL for a post's coordinates or place text.
export function googleMapsLink(post) {
  if (Number.isFinite(Number(post.lat)) && Number.isFinite(Number(post.lng))) {
    return `https://www.google.com/maps/search/?api=1&query=${post.lat},${post.lng}`;
  }
  const text = encodeURIComponent(`${post.destinationPlace || post.pickupPlace || post.area} Dhaka`);
  return `https://www.google.com/maps/search/?api=1&query=${text}`;
}

// This function builds a Google Maps directions URL from pickup to destination.
export function googleDirectionsLink(post) {
  const origin = encodeURIComponent(post.pickupPlace || post.area || "BRAC University Merul Badda");
  const destination = encodeURIComponent(post.destinationPlace || `${post.lat},${post.lng}`);
  return `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${destination}`;
}
