# Mates & Mobility (`mm`, `mates-mobility`)

**Owner:** Mehedi Hasan Jibon (ID: 24301591) — CSE471 Group 6  
**Slug / Route Prefix:** `/mates-mobility` (client), `/api/mates-mobility` (backend)  
**Database Prefix:** `Mm...` models → `mm_...` collections in MongoDB Atlas

## Modules Implemented

### Module 1: Mate Request Posting
- Post requests in 4 categories: `Transport`, `Restaurant`, `Roommate`, `Housemate`.
- Records why (`purpose`), when (`eventDate`, `eventTime`, `expiresAt`), where (`area`, `pickupPlace`, `destinationPlace`, `lat`, `lng`), mates needed (`seatsNeeded`, `seatsLeft`), requirements (`genderPreference`, `department`, `budget`, `habits`), and `companionsNote` (who accompanies whom).
- Posters can edit, close, or delete their own posts; closed and expired posts automatically leave public listings.

### Module 2: Browse, Filter & Map View
- Filter active posts by category, date, area, max budget, min seats left, and keyword.
- Ranks browse results by deterministic rule-based `matchScore` (`0–100`, no AI) comparing `MmProfile` preferences (area, budget, gender, department, time, habits) against each post.
- Displays distance (`km`) from the user's chosen reference area using Haversine coordinates (`kmBetween`).
- Supports optional live Google Maps JS + Places Autocomplete (`VITE_GOOGLE_MAPS_API_KEY` in `client/.env`) with automatic fallback to an interactive Dhaka/BRACU coordinate map + embedded Google Maps (`output=embed`) + direct Google Maps/Directions links when no API key is set.

### Module 3: Matching, Chat, Completion, Ratings & Safety Reports
- Send join requests with a short message; posters accept or decline; acceptance updates `seatsLeft` and adds the user to `acceptedUsers`.
- Private group chat (`mm_messages`) and contact details (`contactPhone`, `contactNote`, `posterEmail`) stay hidden until accepted.
- Posters mark meetups `Completed`, accepted mates confirm participation, and participants submit 1–5 star reviews (`mm_ratings`) updating `avgRating` and `ratingCount` on `MmProfile` (viewable on clickable user profile popups).
- Users report posts or accounts (`mm_reports`); admins review reports to dismiss, remove posts, or suspend accounts (`mm_suspensions`).
- In-app notifications (`mm_notifications`) cover join requests, accept/decline decisions, chat messages, completion alerts, moderation notices, and upcoming meetup reminders.

## Request Flow (Screen → Database)
`client/src/sections/mates-mobility/` (`index.jsx`, `components/*.jsx`) → `client/src/sections/mates-mobility/api.js` → `backend/routes/mates-mobility/index.js` (`requireLogin`) → `backend/routes/mates-mobility/*.routes.js` → `backend/controllers/mates-mobility/*.controller.js` → `backend/models/mates-mobility/*.model.js` → MongoDB `mm_*` collections.

## Remaining Manual Submission Evidence
- Save live Postman success/error screenshots and browser responsive screenshots (desktop, tablet, phone) inside `docs/mates-mobility/postman/` and `docs/mates-mobility/screenshots/`.
