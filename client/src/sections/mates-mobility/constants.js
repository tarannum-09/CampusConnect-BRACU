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

export const CATEGORY_HINTS = {
  Transport: {
    title: "e.g. Morning Uber share from Uttara to BRACU",
    purpose: "e.g. Splitting ride fare to reach 9:30 AM class on time",
    pickupLabel: "Pickup Point",
    pickupPlaceholder: "e.g. Uttara Sector 7 / BRACU Gate 1",
    destLabel: "Destination",
    destPlaceholder: "e.g. BRACU Merul Badda",
    seatsLabel: "Seats Needed",
    budgetLabel: "Fare per Person (BDT)",
    companions: "e.g. 1 friend already in the ride, need 2 more",
    habitNotes: "e.g. On-time departure, AC preferred",
  },
  Restaurant: {
    title: "e.g. Lunch platter split at Aftabnagar",
    purpose: "e.g. Sharing a 4-person platter after afternoon lab",
    pickupLabel: "Meeting Spot",
    pickupPlaceholder: "e.g. BRACU Gate 1",
    destLabel: "Restaurant / Food Court",
    destPlaceholder: "e.g. Aftabnagar Food Street",
    seatsLabel: "Dining Mates Needed",
    budgetLabel: "Estimated Cost per Person (BDT)",
    companions: "e.g. Going with 1 classmate, looking for 2 more",
    habitNotes: "e.g. Halal friendly, budget meal",
  },
  Roommate: {
    title: "e.g. Need 2 roommates for BRACU TARC 4-member room",
    purpose: "e.g. Gathering 4 members for a TARC residential semester room",
    pickupLabel: "Campus / Dorm Block",
    pickupPlaceholder: "e.g. TARC Savar / Hostel Block",
    destLabel: "Room Details",
    destPlaceholder: "e.g. 4-member TARC room (need 2 more)",
    seatsLabel: "Roommates Needed",
    hideBudget: true,
    companions: "e.g. 2 CSE students paired, need 2 more for 4-member room",
    habitNotes: "e.g. Quiet study hours after 11 PM",
  },
  Housemate: {
    title: "e.g. Need 2 housemates for 3-room flat in Rampura",
    purpose: "e.g. Sharing apartment rent, maid, and Wi-Fi near campus",
    pickupLabel: "Landmark / Road",
    pickupPlaceholder: "e.g. Rampura Bridge / Link Road",
    destLabel: "Flat / Apartment Location",
    destPlaceholder: "e.g. East Rampura Block B",
    seatsLabel: "Housemates / Rooms Needed",
    budgetLabel: "Monthly Rent Share (BDT)",
    companions: "e.g. 2 BRACU students already living in the flat",
    habitNotes: "e.g. Shared kitchen, keep common areas tidy",
  },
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
