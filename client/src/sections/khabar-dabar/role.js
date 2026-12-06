// This file chooses the KD interface from the logged-in CampusConnect user.
let role = "student";
try {
  const auth = JSON.parse(sessionStorage.getItem("campusconnect-auth") || "{}");
  if (auth.user && auth.user.role === "admin") role = "admin";
} catch {
  role = "student";
}
export const ROLE = role;
