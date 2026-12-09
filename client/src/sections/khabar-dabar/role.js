// This file chooses the KD interface from the logged-in CampusConnect user.
let role = "student";
try {
  const auth = JSON.parse(sessionStorage.getItem("campusconnect-auth") || "{}");
  if (
    auth.user &&
    (
      auth.user.role === "campus_admin" ||
      (auth.user.role === "admin" && auth.user.section === "khabar-dabar")
    )
  ) role = "admin";
} catch {
  role = "student";
}
export const ROLE = role;
