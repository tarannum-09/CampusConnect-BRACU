# CampusConnect — Complete Study Section & Shared Core Guide

**Owner:** Talha Ali (`Talha-362`, ID `23301504`)  
**Section:** Study Section (`code: st`, `slug: study`)  
**Scope:** Shared CampusConnect core + Study Section Modules 1, 2 & 3 (`backend/{config,controllers,models,routes,seeds,utils,tests}/study/` and `client/src/sections/study/`)

> **Security Note:** This guide contains architecture and code walkthroughs only. Never commit secrets, passwords, `MONGO_URI`, `JWT_SECRET`, or `.env` values to Git (`docs/instruction.md`, Rule 6). Keep all credentials strictly in your private local `backend/.env`.

---

## 1. Big Picture & Team Rules (`docs/instruction.md`)

CampusConnect is **one** application built by 4 members:
- **1 Backend (`backend/`)**: Express + Mongoose using ES modules (`"type": "module"`).
- **1 Client (`client/`)**: React 19 + Tailwind CSS + Vite (`useState` and `useEffect` only — no TypeScript, Redux, or custom Context outside auth).
- **1 MongoDB database (`test` via `MONGO_URI`)**: All 4 sections share the database, separated by collection prefixes (`kd_`, `st_`, `mm_`, `bz_`).

Key rules to remember for every change and viva/modification test:
1. **No `backend/shared/` folder:** App-wide backend code goes directly into `backend/config/`, `controllers/`, `middleware/`, `models/`, `routes/`, `utils/`, `seeds/`. Client-wide shared code goes in `client/src/shared/`.
2. **Sections stay isolated:** You own the `study/` subfolders inside each backend layer (`backend/{config,controllers,models,routes,seeds,utils,tests}/study/`) and `client/src/sections/study/`. Never import from another section's folder or query another section's collections.
3. **Prefixes:** Code `st`, URL slug `study` (`/api/study/...`), Mongoose models `St*`, MongoDB collections `st_*`, env vars `ST_*` / `SEED_ST`, git branch/commits `st/...` and `st: ...`.
4. **Simplicity:** Flow is always **route → controller → model** (no service/repository layers). Keep files ≤ ~150 lines, functions ≤ ~30 lines, 1 React component per `.jsx` file, and update `docs/module.md` every session.

---

## 2. Stage 1 — Backend Startup & Shared Database

### `backend/config/db.js`
- **Lines 3–21 (`connectDB`):** Reads `process.env.MONGO_URI`, throws if missing, and connects Mongoose once for the whole app (`serverSelectionTimeoutMS: 10000`).

### `backend/server.js`
- **Lines 1–16:** Loads `dotenv/config` first so `.env` values are available everywhere, then imports Express, `connectDB`, shared middleware (`notFound`, `errorHandler`), shared `authRoutes`, and **one router + seed** per section (`khabar-dabar`, `study`, `mates-mobility`, `business`).
- **Lines 21–48 (CORS):** Checks `req.headers.origin` against `allowedOrigins` (`http://localhost:5173`, `http://127.0.0.1:5173`), sets `Access-Control-*` headers, and returns `204` for `OPTIONS` preflight requests.
- **Lines 51–52:** Parses JSON and URL-encoded bodies up to `10mb`.
- **Lines 55–63 (Routes):**
  - `L55–57`: `GET /` → `"CampusConnect API is running!"`
  - `L59`: `/api` → `authRoutes` (shared login/signup/admin verification)
  - `L60–63`: `/api/khabar-dabar`, `/api/study`, `/api/mates-mobility`, `/api/business`
- **Lines 66–67:** Mounts `notFound` on unmatched `/api` routes and `errorHandler` for thrown errors.
- **Lines 73–90 (Startup sequence):**
  1. Verifies `JWT_SECRET` exists (`L74–76`).
  2. Connects MongoDB via `connectDB()` (`L78`).
  3. Syncs `User` indexes, seeds demo students (`seedDemoUsers()`), and creates/updates the `campus_admin` account (`ensureCampusAdmin()`) (`L80–82`).
  4. Syncs `StTopic` text/compound indexes (`L84`), then runs `seedStDemoData()` if `SEED_ST === "true"` (`L85`) (and similarly `SEED_KD`, `SEED_MM`).
  5. Starts listening on `process.env.PORT || 5000` (`1798` in local `.env`) (`L70, L88–90`), then runs `autoConfirmExpiredDeliveries()` once at startup and every 15 minutes (`.unref()` so shutdown isn't blocked) to auto-release Delivered Paid escrows past the 72h timeout (`ST_AUTO_CONFIRM_HOURS`).

---

## 3. Stage 2 — Shared Users, Login & Auth Guard

### `backend/models/user.model.js`
- **Lines 5–20 (`User` / `users` collection):** Stores `name`, `studentId`, `email` (`lowercase`), `passwordHash`, `role` (`"user" | "student" | "admin" | "campus_admin"`), `tag`, `emailVerified`, `isDemo`, `section`, `status` (`"active" | "pending" | "rejected"`), `approvedOnce`.
- **Line 22:** Compound unique index `{ email: 1, role: 1 }` so one email can independently hold a student (`user`) account and a section `admin` account.

### `backend/routes/auth.routes.js`
- **Lines 11–16 (Student login):**
  - `POST /api/auth/request-code` & `POST /api/auth/verify-code` (BRACU email OTP signup/login)
  - `POST /api/auth/demo-login` (demo student accounts when `DEMO_LOGIN_ENABLED=true`)
- **Lines 20–24 (Admin registration, login, approval):**
  - `POST /api/auth/register/admin` & `POST /api/auth/login`
  - `GET /api/auth/admins/pending`, `PATCH /api/auth/admins/:id/approve`, `PATCH /api/auth/admins/:id/reject` (all 3 guarded by `requireLogin` + `requireRole("campus_admin")`)

### `backend/middleware/auth.middleware.js`
- **Lines 5–16 (`requireLogin`):** Reads `Authorization` header (`L6`), removes `"Bearer "` (`L7`), returns `401 "Login required"` if missing (`L8`), verifies the JWT with `process.env.JWT_SECRET` (`L11`), and attaches the decoded token payload to `req.user` (`{ id, name, studentId, email, role, tag }`) before calling `next()` (`L12`). Study never checks passwords or builds its own login.
- **Lines 18–24 (`requireRole`):** Returns `403 "Wrong role"` if `req.user.role !== role`.

---

## 4. Stage 3 — Shared Client Shell & Entering Study Section

### `client/src/App.jsx` & `client/src/shared/Dashboard.jsx`
- **`App.jsx` Lines 11–17:** Checks `window.location.pathname` and reads `getAuth()` from `sessionStorage["campusconnect-auth"]`. Routes `/login`, `/register`, and `/campus-admin` before requiring a token.
- **`App.jsx` Lines 18–45:** Guards `/study*`, `/mates-mobility*`, `/business`, and `/khabar-dabar*`; redirects to `/login` if `!auth.token`.
- **`App.jsx` Lines 46–50 & `Dashboard.jsx` Lines 11–43:** Renders the CampusConnect dashboard (`/`) showing cards for all 4 sections plus a `/campus-admin` link when `auth.user?.role === "campus_admin"`.
- In local dev (`vite.config.js`), Vite proxies `/api/*` from `http://localhost:5173` to `http://localhost:1798`.

### `client/src/sections/study/index.jsx`
- **Lines 13–24:** Initializes `route` via `parseHashRoute(window.location.hash)`, reads `getStudyAuth()`, and listens to `window` `"hashchange"` events so switching `#/...` routes updates state and scrolls to top.
- **Lines 79–87 (Hash route table):**
  - `#/` (default) → `<Browse query={route.query} />`
  - `#/resolved` → `<ResolvedLibrary />`
  - `#/resources` → `<Resources />`
  - `#/wallet` → `<WalletLedger />` (balance, held escrow, ledger, admin commission)
  - `#/consultations` → `<Consultations />` (requests + 1-to-1 chat)
  - `#/bookings` → `<BookingSessions />` (helper availability + booked sessions)
  - `#/disputes` → `<Disputes />` (dispute list + admin resolution)
  - `#/notifications` → `<Notifications />` (inbox, channel toggles, delivery log)
  - `#/new` → `<PostTopic />`
  - `#/topics/:id/edit` → `<PostTopic id={...} />`
  - `#/topics/:id/applicants` → `<Applicants id={...} />`
  - `#/topics/:id` → `<TopicDetail id={...} />`
- **Lines 34–59:** Renders the sticky responsive `<header>` (`← Dashboard`, Study nav links, user name, Logout button) and `{page}` inside `<main>`.

### `client/src/sections/study/api.js`
- **Lines 5–28 (`decodeTokenId`, `getStudyAuth`):** Reads `sessionStorage["campusconnect-auth"]`. If `stored.user.id` is missing, base64-decodes the JWT payload (`L7–11`) so frontend ownership checks (`topic.author._id === user.id`) work reliably.
- **Lines 48–68 (`request`):** Sends `fetch` to `${BASE}/api/study${path}${buildQuery(params)}` with `Authorization: Bearer ${auth.token}` and `Content-Type: application/json`, throwing `Error(data.message)` on `!res.ok`.
- **Lines 70–100 (`studyApi`):** Exposes clean API calls (`topics`, `topic`, `createTopic`, `updateTopic`, `deleteTopic`, `similar`, `resolved`, `myTopics`, `bookmarks`, `toggleBookmark`, `apply`, `applicants`, `selectApplicant`, `claimTopic`, `answers`, `postAnswer`, `updateAnswer`, `deleteAnswer`, `toggleUpvote`, `markBestAnswer`, `rateExchange`, `topicRatings`, `trust`, `resources`, `addResource`, `deleteResource`).

---

## 5. Stage 4 — Study Backend Router, Collections & Validation

### `backend/routes/study/index.js`
Combines **12 sub-routers** (61 total endpoints) under `/api/study`:
- `/topics` → `routes/topic.routes.js` (25 endpoints: CRUD, library, apply, quotes, fund, deliver, confirm-delivery, disputes, claim, answers, ratings)
- `/answers` → `routes/answer.routes.js` (4 endpoints)
- `/users` → `routes/user.routes.js` (2 endpoints)
- `/resources` → `routes/resource.routes.js` (3 endpoints)
- `/payments` → `routes/payment.routes.js` (4 SSLCOMMERZ callback endpoints)
- `/wallet` → `routes/wallet.routes.js` (1 endpoint)
- `/disputes` → `routes/dispute.routes.js` (2 endpoints)
- `/consultations` → `routes/consultation.routes.js` (5 endpoints)
- `/availability` → `routes/availability.routes.js` (2 endpoints)
- `/bookings` → `routes/booking.routes.js` (4 endpoints)
- `/notifications` → `routes/notification.routes.js` (6 endpoints)
- `/admin` → `routes/admin.routes.js` (3 endpoints: commission GET/PUT + Study sales GET)

### `backend/routes/study/topic.routes.js` & `utils/study/validate-id.js`
- `router.use(requireLogin)` protects all Study routes (`401` if unauthenticated).
- Named routes (`/similar`, `/bookmarks`, `/mine`, `/resolved`) **must** come before `/:id`, otherwise Express matches `"mine"` or `"bookmarks"` as an `:id` (same for `/read-all`, `/preferences`, `/logs` before `/:id/read` in `notification.routes.js`).
- `validateId(...params)` verifies each route ID with `mongoose.isValidObjectId(...)` and returns `400 { message: "Invalid id" }` early to prevent Mongoose CastErrors.

### Your 18 MongoDB Collections (`St*` / `st_*`)

| Model File | Model Name | Collection | Purpose |
|---|---|---|---|
| `models/topic.model.js` | `StTopic` | `st_topics` | Topic details, `requestType` (`Unpaid`/`Paid`), `budget`, `minTrust`, `agreedPrice`, `anonymous`, `status`, `selectedHelpers`, `claimedBy`, `bestAnswer`, counts, text index |
| `models/answer.model.js` | `StAnswer` | `st_answers` | Answers (`body`, `code`, `files`, `links`), `upvotes`, `upvoteCount`, `isBest` |
| `models/application.model.js` | `StApplication` | `st_applications` | Helper applications (`Pending`, `Selected`, `Declined`), unique `{ topic, helper }` |
| `models/quote.model.js` | `StQuote` | `st_quotes` | Paid topic helper quotes (`price`, `message`, `status`), unique `{ topic, helper }` |
| `models/escrow.model.js` | `StEscrow` | `st_escrows` | SSLCOMMERZ hosted escrow records (`tranId`, `valId`, `paymentStatus`, commission split) |
| `models/wallet.model.js` | `StWallet` | `st_wallets` | Per-user `earnedBalance` and `escrowBalance` |
| `models/transaction.model.js` | `StTransaction` | `st_transactions` | Append-only ledger (`hold`, `release`, `commission`, `refund`) |
| `models/settings.model.js` | `StSettings` | `st_settings` | Admin-configured `commissionPercent` (default `10` / `ST_COMMISSION_PERCENT`) |
| `models/dispute.model.js` | `StDispute` | `st_disputes` | Escrow disputes with partial unique open-dispute index & resolution |
| `models/consultation.model.js` | `StConsultation` | `st_consultations` | Private consultation requests (`Pending`, `Accepted`, `Declined`, `Closed`) |
| `models/message.model.js` | `StMessage` | `st_messages` | 1-to-1 chat messages linked to Accepted consultations |
| `models/availability.model.js` | `StAvailability` | `st_availabilities` | Helper weekly/dated open time windows |
| `models/booking.model.js` | `StBooking` | `st_bookings` | Booked slots with partial unique active-slot lock & Google Calendar link |
| `models/notification.model.js` | `StNotification` | `st_notifications` | In-app notifications with partial unique `reminderKey` index |
| `models/notification-log.model.js` | `StNotificationLog` | `st_notification_logs` | Delivery audit log (`in_app` / `sms`, `sent` / `failed` / `skipped_disabled`) |
| `models/profile.model.js` | `StProfile` | `st_profiles` | Per-user Study `department`, `phone`, `notificationPrefs`, `reputation`, `badges`, `bookmarks`, and `stats` |
| `models/rating.model.js` | `StRating` | `st_ratings` | Mutual 1–5 star ratings, `tags`, `comment`, unique `{ topic, rater }` |
| `models/resource.model.js` | `StResource` | `st_resources` | Curated notes, past questions, slides (`title`, `course`, `resourceType`, `semester`, `url`, `addedBy`) |

---

## 6. Stage 5 — Flow 1: Posting, Suggestions, Browsing & Anonymity

### `PostTopic.jsx` & `TopicDetailsFields.jsx`
- **Draft & Edit (`PostTopic.jsx` L17–56):** Loads any draft from `localStorage["cc_st_topic_draft"]` for new topics (`L17–25`), or calls `studyApi.topic(id)` in edit mode (`L43–56`).
- **Live Similar Suggestions (`L58–63`):** Debounces `form.title` (`300ms`, ≥ 3 chars) and calls `studyApi.similar(q)` to render `<SimilarSuggestions />` (`L110`).
- **Submit (`L66–93`):** Validates `title`, `description`, `course`, and `budget > 0` for `Paid`; sends `studyApi.createTopic` or `studyApi.updateTopic`, clears the draft, and redirects to `#/topics/${id}`.
- **Metadata Fields (`TopicDetailsFields.jsx` L12–77):** Renders course selector / custom uppercase course input, `category`, comma-separated `tags`, `urgency` buttons, validated `http(s)://` attachments (`L12–18`), and the `anonymous` toggle (`L75`).

### `topic.controller.js`, `topic-library.controller.js`, & `utils/serialize.js`
- **`parseNewTopic` (`topic.controller.js` L20–48):** Validates non-empty fields, `title.length <= 120`, valid `CATEGORIES`/`URGENCIES`/`REQUEST_TYPES`, and requires `budget > 0` + `0 <= minTrust <= 100` on `Paid` (zeroed on `Unpaid`).
- **`createTopic` (`L52–61`):** Ensures caller has an `StProfile`, creates `StTopic` (`st_topics`), populates `author`, and serializes with `serializeTopic`.
- **`serializeTopic` (`utils/serialize.js` L6–33):**
  - Checks `isOwner` (`viewerId === authorId`, `L10`) and `isModerator` (`["admin", "campus_admin", "moderator"].includes(viewer.role)`, `L11`).
  - **Anonymity (`L13–20`):** If `data.anonymous && !isOwner && !isModerator`, returns `author: { name: "Anonymous" }`. Owners see a privacy note (`visibility`); moderators always see the author.
  - Marks `isBookmarked` from `viewerProfile.bookmarks` (`L28–31`).
- **`getTopics` (`topic.controller.js` L64–87):** Filters by `$text` (`q`), `course`, `category`, `tag`, `requestType`, `status`, sorts (`newest`, `oldest`, `most_answers`, `relevance`), and paginates (`page`, `limit`).
- **`updateTopic` / `deleteTopic` (`L101–132`):** Owner-only; resolved/closed topics cannot be edited (`L105`), and resolved topics cannot be deleted (`L122`). Deleting cascades across `StAnswer`, `StApplication`, `StRating`, and `StProfile.bookmarks` (`L124–129`).
- **`getSimilarTopics` (`topic-library.controller.js` L26–47):** Searches `status: "Resolved"` topics with `$text` (limit 5), falling back to a regex on `title`/`tags` (no AI).
- **`myTopicsFilter` & `getMyTopics` (`L78–93`):** Queries `{ $or: [{ author: userId }, { selectedHelpers: userId }] }` so both topics you posted **and** topics where you were accepted to help appear in **My topics** (`#/?tab=mine`).
- **`toggleBookmark` (`L50–66`):** Atomically adds/removes `topic._id` on `StProfile.bookmarks` and updates `StTopic.bookmarksCount`.
- **`Browse.jsx` (`L21–81`):** Reads URL hash query parameters, debounces search typing (`350ms`), calls `fetchTabTopics(tab, params)` (`all`, `bookmarks`, `mine`), and fetches per-status badge counts (`L76–79`).

---

## 7. Stage 6 — Flow 2: Applications, Single Helper Selection & Answers

### `TopicDetail.jsx`
- **`checkCanAnswer` (`L14–18`):** UI guard matching backend rules: false if owner or `Closed`; if `Paid`, requires `selected`; if `Unpaid`, allows `!hasAccepted || selected`.
- **`loadAll` (`L31–44`):** Fetches `studyApi.topic(id)`, `studyApi.answers(id)`, and `studyApi.topicRatings(id)` in parallel.
- **`UI Blocks` (`TopicDetail.jsx`):** Renders owner actions (`Review applicants`, `Edit`, `Delete`), helper actions (`I can help` modal, `"You were accepted as the helper"` chip), `<EscrowPanel />`, inline `<TopicQuotes />` / `<TopicApplicants />` for the owner, `<AnswerForm />` when `canAnswer`, an amber locked-answer banner when `answersMeta.locked` is true on Paid topics, `<AnswerItem />` list (hiding **Mark best** on Paid topics), and `<RatingPanel />` when `Resolved` or `Completed`.

### `application.controller.js`
- **`applyToHelp` (`L9–32`, `POST /api/study/topics/:id/apply`):**
  - Blocks topic owners (`L12`), closed/resolved topics (`L13`), and topics with `selectedHelpers.length > 0` (`L14`).
  - On `Paid` topics (`L17–22`), checks `computeTrust(profile).score >= topic.minTrust` (`403` if too low).
  - Blocks duplicate applications (`L24–25`) and creates `StApplication` (`st_applications`, `Pending`).
- **`getApplicants` (`L35–66`, `GET /api/study/topics/:id/applicants`):** Owner or moderator only (`L38–40`); computes each applicant's trust score and sorts descending by `trustScore` (`L63`).
- **`selectApplicant` (`L69–95`, `PATCH /api/study/topics/:id/applicants/:appId/select`):**
  - Owner only (`L72`), blocks resolved/closed (`L73`), and allows **only one** accepted helper (`L74`).
  - Sets chosen application to `"Selected"` (`L76`), marks all others `"Declined"` (`L79`), and updates `StTopic` with `selectedHelpers: [helperId]`, `claimedBy`, `claimedAt`, and `status: "In progress"` (`L80–88`).

### `answer.controller.js`
- **`canUserAnswerTopic` (`L9–22`):** Single backend authority:
  - Blocks `Closed` (`L10`) and self-answering (`L11`).
  - **Paid:** only users in `selectedHelpers` (`L15–17`).
  - **Unpaid:** anyone except poster until `selectedHelpers.length > 0`, after which only the accepted helper (`L18–21`).
- **`postAnswer` (`answer.controller.js`):** Checks `canUserAnswerTopic`, requires non-empty `body`, creates `StAnswer` (`st_answers`) with `code`, `files`, `links`, increments `StTopic.answersCount`, and moves `Open` → `In progress`. On Paid topics not yet `Delivered`, sends `"Answer submitted (locked)"` notification without leaking content.
- **`getAnswers` (`answer.controller.js`):** Calls `getAnswerVisibility(topic, req.user)` first. On **Paid** topics, the accepted helper can draft/submit answers right after acceptance, but the seeker and others receive `{ locked: true, lockedMessage, total, answers: [] }` until escrow is funded **and** the helper marks the work `Delivered` (`Delivered`/`Completed`/`Disputed`/`Refunded`). Accepted helpers and Study/Campus admins always see answers. When unlocked, sorts by `top` (`isBest: -1, upvoteCount: -1, createdAt: 1`), `newest`, or `oldest`; maps `upvotes` array to `hasUpvoted` boolean.
- **`updateAnswer` & `deleteAnswer`:** Author-only; `isBest` answers cannot be deleted.

---

## 8. Stage 7 — Flow 3: Upvotes, Best Answer, Trust Score & Mutual Rating

### `answer-actions.controller.js`
- **`toggleUpvote` (`POST /api/study/answers/:id/upvote`):** Blocks self-upvotes and locked Paid answers (`403` via `getAnswerVisibility`); atomically adds (`$addToSet` + `$inc: 1`) or removes (`$pull` + `$inc: -1`) caller ID on `StAnswer`.
- **`markBestAnswer` (`PATCH /api/study/answers/:id/best`):**
  - Owner only; calls `canMarkBestAnswer(topic)` to block Paid escrow lifecycle states (`Assigned`/`Funded`/`Delivered`/`Disputed`/`Completed`/`Refunded`) with `409` so escrow can never be stranded.
  - Atomically updates `{ _id: topic._id, bestAnswer: null, status: { $in: ["Open", "In progress"] } }` → `{ bestAnswer: answer._id, status: "Resolved", resolvedAt: new Date() }`.
  - Sets `answer.isBest = true` (`L61–62`).
  - Increments helper's `reputation` by `BEST_ANSWER_POINTS` (`15`), `stats.acceptedAnswers`, and `stats.completedRequests` (`L65`); increments seeker's `stats.completedRequests` (`L66`).
  - Calls `awardBadges` (`L9–19`) to grant `"First accepted"`, `"10 accepted"`, `"Rising star"`, `"50 helped"`.

### `utils/profile.js`, `utils/trust.js`, & `rating.controller.js`
- **`getOrCreateProfile` (`profile.js` L7–18):** Upserts `StProfile` atomically and handles MongoDB duplicate-key `11000` race errors safely.
- **`computeTrust` (`trust.js` L13–34):** Computes `0–100`:
  - `accepted = min(35, acceptedAnswers * 2)` (`L17`)
  - `ratings = ratingCount ? round((avgRating / 5) * 35) : 0` (`L18`)
  - `completed = min(30, round(completedRequests * 1.25))` (`L19`)
  - `disputes = -2 * lostDisputes` (`L20`)
  - Clamped `0..100` (`L21`) → `New` (`0–24`), `Building` (`25–49`), `Trusted` (`50–79`), `Highly Trusted` (`80–100`) (`L5–10`).
- **`rateExchange` (`rating.controller.js` L13–44):** Only allowed after `status === "Resolved"` (`L16`), only between seeker and best-answer helper (`L21–24`), integer `1..5` + valid `RATING_TAGS` (`L28–31`), one rating per rater per topic (`L33`), updates `StRating` and `StProfile.stats.ratingTotal/Count` (`L36–41`).
- **`getTopicRatings` (`L47–72`):** Reveals ratings only when `ratings.length >= 2` **or** 7 days (`REVEAL_RATINGS_AFTER_MS`) have elapsed since `resolvedAt` (`L52–55`).

*(Curated resources follow the same pattern in `controllers/resource.controller.js` `L9–52` using `StResource` / `st_resources`, restricting `POST`/`DELETE` to `admin` / `campus_admin`.)*

---

## 9. Module 3 Architecture Quick Reference

- **Quotes (`models/quote.model.js`, `controllers/quote.controller.js`):** Paid topics accept helper quotes (`minTrust` enforced). Accepting one quote uses an atomic `findOneAndUpdate` filter (`buildAcceptQuoteFilter`) to mark the topic `Assigned`, set `agreedPrice`, and close all other quotes.
- **SSLCOMMERZ Escrow (`config/payment-settings.js`, `controllers/payment*.controller.js`, `models/escrow.model.js`):** Mirrors Khabar Dabar's self-contained hosted checkout using `ST_SSLCOMMERZ_*` and `ST_PUBLIC_API_URL`. Validation hits `validationserverAPI.php` and idempotently moves `Assigned` → `Funded`, holding escrow atomically.
- **Delivery, Commission, Admin Sales & Ledger (`controllers/delivery.controller.js`, `controllers/wallet.controller.js`, `utils/ledger.js`):** `runInTransaction()` wraps `mongoose.startSession().withTransaction()` for holds, releases, commissions (`StSettings`), and dispute settlements with `$gte` non-negative guards. `server.js` runs `autoConfirmExpiredDeliveries()` at startup and every 15 minutes for the 72h timeout (`ST_AUTO_CONFIRM_HOURS`). `GET /api/study/admin/sales` feeds `CampusAdmin` and `CampusAdminSales` (`/campus-admin?view=sales&section=study`), reconciling `partial_split` disputes across both completed/commission/payout and refunded totals. All Study admin endpoints (`sales`, `commission`, `disputes`) enforce `isStudyOrCampusAdmin(req.user)` (`campus_admin` or `admin` with `section === "study"`).
- **Disputes (`models/dispute.model.js`, `controllers/dispute.controller.js`, `utils/dispute-ledger.js`):** Partial unique index allows at most one `Open` dispute per topic. Study/Campus admins resolve as `full_refund`, `partial_split`, or `release` inside a transaction; losers incur `-2 * lostDisputes` on `computeTrust()`.
- **Consultations & Chat (`models/consultation.model.js`, `models/message.model.js`, `controllers/consultation.controller.js`):** Request → accept/decline → rate-limited 1-to-1 messaging (30 msg/min via `utils/rate-limit.js`).
- **Availability, Booking & Calendar (`utils/booking-slots.js`, `utils/google-calendar.js`, `controllers/availability.controller.js`, `controllers/booking.controller.js`):** Partial unique index prevents double-booking active slots; Google Calendar REST API syncs via `ST_GOOGLE_*` using Node built-in `fetch` (graceful `calendarStatus: "skipped"` fallback when unconfigured).
- **Notifications & Delivery Log (`models/notification*.model.js`, `utils/notify.js`, `utils/reminders.js`, `controllers/notification.controller.js`):** Dispatches in-app + optional SMS (`ST_SMS_*` + built-in `fetch`), logs every attempt (`sent`/`failed`/`skipped_disabled`), deduplicates upcoming session reminders (`ST_REMINDER_HOURS`), and surfaces the Alerts bell badge in `StudyTabs.jsx` plus `#/notifications`.

**Postman Collection:** `docs/study/postman/study.postman_collection.json` (60 endpoints; add `GET /api/study/admin/sales` if exporting fresh).  
**Tests:** Run `node --test tests/study/*.test.js` in `backend/` (42 Study tests; 65 total backend tests) and `npm run build` in `client/`.

---

## 10. Live Modification Test Cheat Sheet

When asked to **add a field, validation rule, or filter** live:
1. Check **"Where to change"** in `docs/module.md` to jump straight to the exact files.
2. Edit in 4 places:
   - **Constants / Model:** `backend/config/study/constants.js` + `backend/models/study/*.model.js`
   - **Validation / Query:** Plain `if` checks or filter logic in `controllers/*.controller.js`
   - **UI Input & Display:** Form component (`TopicDetailsFields.jsx`, `AnswerForm.jsx`, etc.) + card/detail component (`TopicCard.jsx`, `TopicDetail.jsx`, etc.)
   - **Verify & Log:** Run `node --test` in `backend/`, build `client/`, test in browser, and add a line to `docs/module.md`.
