# CampusConnect: Progress Board (Sections x Modules)

**CSE471, Group 6.** Read [`docs/instruction.md`](instruction.md) first. Central branch: **`merged_project`**. This file is shared by all four members and is updated **every session that changes something**.

**Last updated:** 2026-12-22

**Words:** a **Section** is one member's part of CampusConnect (Khabar Dabar, Study Section, Mates & Mobility, Business Section). **Module 1 / 2 / 3** are the feature stages from *Assignment 01: Functional Requirements*; every section has features in each Module.

## How to update this file

1. Edit **only your own section's block**. Never delete or rewrite another member's text.
2. Features come from Assignment 01. Tick `[x]` only when it works end to end and you tested it. If you cut a feature, mark `[-]` and write why.
3. Add a changelog line at the **top** of your changelog: `YYYY-MM-DD | who | what changed`.
4. Keep "Where to change" current: it is how you find code during the live modification test.
5. Conflict in this file after a pull? Keep **both** sides' lines.

Status words: `Not started`, `In progress`, `Built` (works locally), `Merged` (in `merged_project`, tested after merge).

---

## Overview

| Section | Owner | Code | Slug | Module 1 | Module 2 | Module 3 |
|---|---|---|---|---|---|---|
| Khabar Dabar | Tarannuma Talukder | `kd` | `khabar-dabar` | Built | Built | In progress |
| Study Section | Talha Ali | `st` | `study` | Built | Built | In progress |
| Mates & Mobility | Mehedi Hasan Jibon | `mm` | `mates-mobility` | Built | Built | Built |
| Business Section | Shah Ma Saiyara Srija | `bz` | `business` | Built | Built | Built |

## Shared (team-owned: change only by agreement)

| Piece | Owner | Status |
|---|---|---|
| Repository, folder skeleton, `.gitignore`, central branch `merged_project` | Group 6 | [x] |
| One MongoDB Atlas database (`MONGO_URI` in `backend/.env`) | Group 6 | [x] |
| Dashboard: home page with the four section tiles (common workflow c3) | CampusConnect shared owner | [x] |
| Student registration and login with emailed codes (any valid email) | CampusConnect shared owner | In progress |
| Admin login | CampusConnect shared owner | [x] |
| App-wide auth and client helpers: `requireLogin`, `requireRole`, `getAuth`, `authApi`, `CampusNavigation`, `CampusAdmin` | Group 6 | [x] |

Student email ownership is checked with a one-time email code. Section admins use a separate email/password registration and require CampusConnect approval once, then approved accounts use normal login without another approval. The same email may have separate student and admin records. Roles: `user` (tag `student`), `admin`, and `campus_admin`.

Shared environment variables: `PORT`, `MONGO_URI`, `JWT_SECRET`, `CLIENT_ORIGIN`, `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USER`, `EMAIL_PASS`, `EMAIL_FROM`, `DEMO_LOGIN_ENABLED`.

**Central branch (`merged_project`, 2026-12-22):** `merged_project` is now the primary central branch for CampusConnect (legacy branches remain untouched unless a specific branch needs changes). `backend/sections/` has been removed; each section's backend files now live inside `backend/{config,controllers,models,routes,seeds}/<slug>/` (plus optional `utils/<slug>/`, `tests/<slug>/`, `scripts/<slug>/`). Client files remain under `client/src/sections/<slug>/`. Every section now has a `docs/<slug>/overview.md` (`docs/khabar-dabar/overview.md` recovered from commit `1073145`). `CampusAdmin` and `authApi` are synced with the Business `/api/business/products` and rejection-reason API, and `client/package.json` adds `chart.js` and `react-chartjs-2`.

---

<!-- ================= SECTION: KHABAR DABAR (owner: Tarannuma Talukder) ================= -->

## Section: Khabar Dabar (`kd`, `khabar-dabar`)

**Owner:** Tarannuma Talukder  **Purpose:** users pre-order canteen food and collect it at a pillar; the admin manages the menu and incoming orders.
Selected scope is described in [`docs/khabar-dabar/overview.md`](khabar-dabar/overview.md) (archived Dec 4 overview snapshot). Features not listed there were cut.

### Module 1: Station & Menu Management with Live Availability Board
- [ ] 1. Pickup counters are Pillar 6 and Pillar 12; new orders are randomly assigned after payment (database end-to-end check pending)
- [x] 2. Admin adds, updates, deletes menu items (name, description, price, category, image link). Categories simplified to three: Breakfast, Lunch, Kebab/Snack
- [x] 3. Admin toggles Available / Out of Stock (Station Staff role merged into admin)
- [x] 4. Home screen lists available foods first, out-of-stock below; pickup pillar is hidden until order placement
- [-] Separate "Juice Bar" beverage category and all-day snack split (cut: simplified to three categories)

### Module 2: Time-Gated Pre-Ordering (selected scope: pre-ordering and order management)
- [x] Browse by category; unavailable food cannot be ordered
- [ ] Admin selects individual hours for Breakfast, Lunch, and Kebab/Snack or one shared hours window for all meals; inactive mode controls are disabled and order requests use the selected mode (database end-to-end check pending)
- [x] Cart: add, quantity up/down, remove; order summary and total
- [ ] Pickup date and time; pillar is assigned after sandbox payment is verified (database end-to-end check pending)
- [ ] Order submission with server-side validation; status changes from Pending Payment to Confirmed after sandbox verification (end-to-end test pending)
- [x] User order details and "your orders" with live status
- [x] Admin incoming-orders screen and status updates (Confirmed, Preparing, Ready, Completed)
- [x] Admin POS sales screen for today's sales, monthly sales, all-time sales, and a daily sales table
- [-] Next-day browsing with time windows, 3:30 PM evening unlock, Juice Bar queue estimates, order inquiries, availability alerts (cut)

### Module 3: Payment, Confirmation and Pickup Verification
- [ ] SSLCOMMERZ sandbox hosted checkout; server validates transaction ID, amount and BDT currency before confirming an order (needs sandbox credentials and public HTTPS callback testing)
- [ ] Order confirmation shows the randomly assigned Pillar 6 or Pillar 12 after verified payment (database end-to-end check pending)
- [ ] Unique pickup token generated after verified payment and shown to the user (sandbox end-to-end test pending)
- [x] Admin pickup verification: enter the token, see the order, mark Completed
- [-] bKash-only integration, 5-minute stock lock, automatic refunds, Unclaimed after 45 minutes, on-spot inspection checklist (not in the selected scope)

### Other work
- [x] MongoDB Atlas connection works
- [x] New orders tied to the **logged-in** student account
- [x] Code organized in `backend/{config,controllers,models,routes,seeds}/khabar-dabar` and `client/src/sections/khabar-dabar` with the `/api/khabar-dabar` prefix and `kd_` collections
- [ ] Welcome screen and Food detail screen from the Figma
- [ ] Verify category cutoffs and random pickup assignment through the live menu and order API
- [ ] Postman evidence (success and error screenshot for every endpoint); restart persistence check; Atlas screenshots

### Routes

| Method | Path | What it does | Who |
|---|---|---|---|
| GET | `/api/khabar-dabar/foods` | List foods; student results hide categories outside their configured Bangladesh-time window | logged-in user |
| GET | `/api/khabar-dabar/foods/:id` | One food item | any user |
| POST | `/api/khabar-dabar/foods` | Add food | admin |
| PUT | `/api/khabar-dabar/foods/:id` | Edit food | admin |
| DELETE | `/api/khabar-dabar/foods/:id` | Delete food | admin |
| PATCH | `/api/khabar-dabar/foods/:id/availability` | Available / out of stock | admin |
| GET | `/api/khabar-dabar/stations` | Pillar 6 and Pillar 12 with menu counts | logged-in user |
| GET | `/api/khabar-dabar/categories` | List all three categories for student and admin screens | logged-in user |
| GET | `/api/khabar-dabar/menu-hours` | Get individual and shared windows, selected mode, and active meal status | logged-in user |
| PUT | `/api/khabar-dabar/menu-hours` | Save the selected individual or shared same-day meal window mode | admin |
| POST | `/api/khabar-dabar/orders` | Validate order, save it pending, and return a sandbox checkout URL | logged-in user |
| GET | `/api/khabar-dabar/orders/:id` | One order; students can read only their own | logged-in user |
| GET | `/api/khabar-dabar/orders` | All orders (filters: `status`, `station`) | admin |
| PATCH | `/api/khabar-dabar/orders/:id/status` | Update order status | admin |
| PATCH | `/api/khabar-dabar/orders/:id/pickup-verify` | Verify pickup token and complete the order | admin |
| POST | `/api/khabar-dabar/payments/sslcommerz/success` | Validate a successful sandbox return before confirming the order | SSLCOMMERZ |
| POST | `/api/khabar-dabar/payments/sslcommerz/fail` | Return the student to checkout after a failed payment | SSLCOMMERZ |
| POST | `/api/khabar-dabar/payments/sslcommerz/cancel` | Return the student to checkout after a cancelled payment | SSLCOMMERZ |
| POST | `/api/khabar-dabar/payments/sslcommerz/ipn` | Validate server-to-server payment notification | SSLCOMMERZ |
| POST | `/api/auth/request-code` | Request a student registration or login code | public |
| POST | `/api/auth/verify-code` | Verify a student email code and return a login token | public |
| POST | `/api/auth/demo-login` | Sign in as a seeded demo student when enabled | public |
| POST | `/api/auth/register/admin` | Request Khabar Dabar admin verification | public |
| POST | `/api/auth/login` | Admin or CampusConnect admin password login | public |
| GET | `/api/auth/admins/pending` | List pending section admins | campus admin |
| PATCH | `/api/auth/admins/:id/approve` | Approve a section admin | campus admin |
| PATCH | `/api/auth/admins/:id/reject` | Reject a section admin | campus admin |

### Data
`kd_foods` (model `KdFood`; new/edited foods use both Pillar 6 and Pillar 12), `kd_orders` (model `KdOrder`; records owner, payment state, transaction ID, and the assigned pillar after verified payment; pickup tokens have a partial unique index on string values), `kd_counters` (model `KdCounter`), `kd_menu_hours` (model `KdMenuHours`; stores all three individual meal windows, one shared all-meals window, and the selected `individual` or `shared` mode).
Shared data: `users` (model `User`) for students, section admins, and CampusConnect admins; `auth_codes` (model `AuthCode`) stores hashed, expiring student codes.

### Pages (client)
Section entry: `client/src/sections/khabar-dabar/index.jsx`. Shared navigation: `client/src/shared/CampusNavigation.jsx` provides the CampusConnect-only feature bar, scoped to a section for section admins.
User: email-code registration/login, dashboard, menu with closed-meal notices and cart/order shortcuts beneath the meal categories, cart, checkout, SSLCOMMERZ sandbox payment, payment result, order details, your orders. Admin: separate section admin login, menu management, meal-hours settings, incoming paid orders, and POS daily/monthly/all-time sales with paid order details. CampusConnect admin: section sales and request summaries, recent cross-section request activity, section-admin and business approvals, and complaint moderation for Mates safety reports.

### Environment variables
`PORT`, `MONGO_URI`, `JWT_SECRET`, `CLIENT_ORIGIN`, `SEED_KD`, `KD_SSLCOMMERZ_STORE_ID`, `KD_SSLCOMMERZ_STORE_PASSWORD`, `KD_PUBLIC_API_URL` (externally reachable HTTPS backend origin for gateway callbacks), `CC_ADMIN_EMAIL`, `CC_ADMIN_PASSWORD`, `CC_ADMIN_RESET_PASSWORD` (one-time password reset when true), `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USER`, `EMAIL_PASS`, `EMAIL_FROM`, `DEMO_LOGIN_ENABLED`, `DEMO_USER_1_EMAIL`, `DEMO_USER_1_PASSWORD`, `DEMO_USER_2_EMAIL`, `DEMO_USER_2_PASSWORD`, optional `DEMO_USER_3_EMAIL` and `DEMO_USER_3_PASSWORD`; client: `VITE_API_URL`.

### Packages added
Backend: `express`, `dotenv`, `mongoose`, `jsonwebtoken`, `nodemailer`. Client: `react`, `react-dom`, `vite`, `tailwindcss`.

### Where to change (feature -> files; paths are inside the section folders)

| I want to change... | Files |
|---|---|
| The 3 categories / pickup pillars / cutoff times / order statuses | `config/constants.js` |
| Admin-managed individual/shared meal hours and student active window | `components/AdminMealHours.jsx`, `components/shared.jsx` (`useMenu`), `client api.js`, `routes/food.routes.js`, `controllers/menu-hours.controller.js`, `models/menu-hours.model.js`, `config/constants.js` |
| Add a field to food (for example calories) | `models/food.model.js`, `controllers/food.controller.js` (`parseFood`), `AdminMenu.jsx` (form), `StudentMenu.jsx` (card) |
| Validation rules for food | `controllers/food.controller.js` (`parseFood`) |
| A filter on the menu | `controllers/food.controller.js` (`getFoods`), `StudentMenu.jsx` |
| Currency label ("Tk") | `components/shared.jsx` (`tk`) |
| Order rules (quantity, random Pillar 6/12 assignment, sandbox payment, meal-hour checks) | `controllers/payment.controller.js`, `controllers/order.controller.js`, `controllers/menu-hours.controller.js`, `config/constants.js` |
| Sandbox checkout and transaction validation | `controllers/payment.controller.js`, `controllers/payment-callback.controller.js`, `config/payment-settings.js`, `routes/order.routes.js`, `models/order.model.js` |
| Checkout and payment-result screens | `components/StudentFlow.jsx`, `index.jsx`, `api.js` |
| Checkout checks (pickup date, time and phone) | `components/StudentFlow.jsx` (`Checkout`) |
| Admin status buttons / colours | `components/AdminOrders.jsx`, `components/shared.jsx` (`STATUS_STYLE`) |
| Admin POS daily/monthly sales | `components/AdminSales.jsx`, `client/src/sections/khabar-dabar/api.js` |
| How often screens refresh | `StudentMenu.jsx` (`useMenu(30000)`), `AdminOrders.jsx` (15000) |
| Demo menu | `backend/seeds/khabar-dabar/seed.js` |
| Section routes and mount | `backend/routes/khabar-dabar/index.js`, `backend/server.js` |
| Section client entry | `client/src/sections/khabar-dabar/index.jsx`, `client/src/App.jsx` |
| Khabar Dabar API calls | `client/src/sections/khabar-dabar/api.js` |
| Pickup tokens and verification | `backend/models/khabar-dabar/order.model.js`, `backend/controllers/khabar-dabar/order.controller.js`, `client/src/sections/khabar-dabar/components/StudentFlow.jsx`, `client/src/sections/khabar-dabar/components/AdminOrders.jsx` |
| Repair old KD order indexes after pickup-token schema change | `backend/scripts/khabar-dabar/fix-order-indexes.js` |
| Shared login and registration | `backend/controllers/auth.controller.js`, `backend/routes/auth.routes.js`, `backend/models/user.model.js`, `client/src/shared/AuthPage.jsx`, `client/src/shared/authApi.js` |
| Separate student/admin sessions in different tabs | `client/src/shared/authApi.js`, `client/src/sections/khabar-dabar/api.js`, `client/src/sections/khabar-dabar/role.js` |
| Student email codes and SMTP delivery | `backend/controllers/student-auth.controller.js`, `backend/models/auth-code.model.js`, `backend/utils/email.js`, `client/src/shared/AuthPage.jsx` |
| Demo accounts and fallback login | `backend/seeds/demo-users.seed.js`, `backend/controllers/demo-auth.controller.js`, `client/src/shared/AuthPage.jsx` |
| Shared dashboard and four CTAs | `client/src/shared/Dashboard.jsx`, `client/src/App.jsx` |
| CampusConnect admin dashboard, section sales, and complaint moderation | `client/src/shared/CampusAdmin.jsx`, `client/src/shared/CampusAdminSales.jsx`, `client/src/shared/CampusModeration.jsx`, `client/src/shared/CampusNavigation.jsx`, `backend/controllers/auth.controller.js`, Business inquiry and Mates report controllers |

### Known issues and open decisions
- New orders use Pillar 6 or Pillar 12, selected randomly after payment submission. The assigned location appears on the student receipt and admin order list. Existing orders keep their saved pickup pillar.
- New and edited foods are configured for both pickup pillars; old service-pillar values are hidden from student menu and admin menu screens and do not block mixed-food orders.
- Meal windows default to 00:00-23:59 in both modes so payment and UI testing stays open until a KD admin saves a schedule. The admin can select individual windows per meal or one shared window for all meals; only the selected mode gates student browsing and order requests. Admin-entered windows use Bangladesh time. Individual windows must be same-day; shared windows may cross midnight but start and end times cannot be identical.
- The student menu refreshes foods and meal status every 15 seconds. Closed categories stay visible as disabled tabs with their configured hours; the server checks the same saved window before starting payment.
- Legacy food categories are matched despite casing or surrounding spaces. A truly unsupported category cannot be ordered; the payment API reports the affected food and category so a KD admin can correct it in menu management.
- SSLCOMMERZ sandbox is used for hosted checkout. Orders stay pending and are hidden from admins until server-side validation confirms the transaction ID, BDT amount, and currency. No card details are collected by Khabar Dabar.
- Pending orders have no pickup-token value. `kd_orders` uses a partial unique string index for tokens; after updating the schema, run `node .\scripts\khabar-dabar\fix-order-indexes.js` once from `backend` to replace the old index. This syncs indexes only for `kd_orders` and does not change order documents.
- Gateway returns and IPN callbacks require `KD_PUBLIC_API_URL` to point to a publicly reachable HTTPS backend. Localhost alone cannot receive provider callbacks; use a deployed backend or HTTPS tunnel for end-to-end sandbox testing. No sandbox credentials or callback endpoint were available for this code change, so live sandbox verification remains pending.
- Only Khabar Dabar records paid transactions. Study paid-topic budgets, Mates & Mobility post budgets, and Business product listing prices are shown as section records, not completed sales or revenue.
- CampusConnect moderation is for Mates safety reports; Study help topics remain Study requests and are not moderation complaints. Business customers remain in the Business Section's existing inquiry workflow. No shared complaint-intake system is added.
- Student registration/login requires a configured SMTP sender and MongoDB connection.
- Student registration email requires working SMTP; it currently must be corrected if the sender returns `EAUTH 535 AUTH PLAIN`.
- Student registration and section-admin registration accept any valid email address and do not impose a password length.
- Login and registration fix (2026-12-05): shared code patched; the local `.env` steps below are still needed:
  - `JWT_SECRET` must be in `backend/.env`. Every login signs a token with it; `server.js` now refuses to start without it ("Set JWT_SECRET in backend/.env").
  - Demo login needs `DEMO_LOGIN_ENABLED=true` and the `DEMO_USER_*` lines in `backend/.env` (passwords at least 8 characters); otherwise it answers "Demo login is disabled".
  - Fixed: `backend/seeds/demo-users.seed.js` now creates each missing demo user at startup (before, it ran only on an empty users collection) and keeps demo passwords in step with `.env`.
  - Fixed: `backend/controllers/student-auth.controller.js` deletes the code record when the email fails, so SMTP failures no longer cause "Too many code requests".
  - Gmail SMTP needs a 16-character App Password in `EMAIL_PASS` (2-Step Verification on, then Google Account > App passwords). Code cannot fix this.
- Demo login requires `DEMO_LOGIN_ENABLED=true` and two configured demo accounts; missing demo users are created at server start.
- CampusConnect admin credentials are created at startup from `CC_ADMIN_EMAIL` and `CC_ADMIN_PASSWORD`; set `CC_ADMIN_RESET_PASSWORD=true` for one startup to replace an existing CC admin password, then turn it off.
- Section admins and student email-code registration may use any valid email address; student registration has no password-length prerequisite. Section admins require CampusConnect approval once during registration, not on later logins. Student and admin roles are stored as separate records using the same email.
- Demo accounts are created only when `DEMO_LOGIN_ENABLED=true`; an existing real account with a demo email is never changed.

### Changelog (newest first)
```text
2026-12-10 | Tarannuma | Restored the KD admin navigation links for menu availability, upcoming orders, meal hours, and sales
2026-12-10 | Tarannuma | Limited the CampusConnect admin navbar to Dashboard and individual sales links for all four sections
2026-12-10 | Tarannuma | Added CampusConnect dashboard sales/request summaries, pending approvals, and complaint notices; limited moderation to Mates reports
2026-12-09 | Tarannuma | Added a Back control beneath the central navbar with same-app history and section-home fallback
2026-12-09 | Tarannuma | Added Cart and Your orders shortcuts below the meal categories in the Khabar Dabar menu sidebar
2026-12-09 | Tarannuma | Restored the Dashboard nav item and breadcrumb trail, and made active navigation state match the selected feature only
2026-12-09 | Tarannuma | Consolidated feature navigation into one role-scoped CampusConnect navbar and replaced the dashboard Khabar Dabar icon with its logo
2026-12-09 | Tarannuma | Fixed Business section render crash when no getAuth prop is passed and passed the correct admin access flag
2026-12-09 | Tarannuma | Kept one Logout button: central navbar for students and CampusConnect admins, and section navbar only for section admins
2026-12-09 | Tarannuma | Restricted section admins to their own section navigation and added Logout to every section and CampusConnect role navbar
2026-12-09 | Tarannuma | Added role-specific KD POS navigation and daily/monthly sales, removed the CampusConnect breadcrumb strip, and added central CampusConnect admin section navigation
2026-12-06 | Tarannuma | Rewrote README for the full team project and clarified that app-wide backend code must not use a backend/shared folder
2026-12-06 | Tarannuma | Added root ignore rules for local environment files and generated client builds
2026-12-06 | Tarannuma | Added spacing between the payment information notice and pay button
2026-12-06 | Tarannuma | Fixed shared schedule responses to copy Mongoose subdocument time fields correctly
2026-12-06 | Tarannuma | Allowed shared meal-hour windows to cross midnight and kept student availability checks active overnight
2026-12-06 | Tarannuma | Added a fourth all-meals time-gate card and mutually exclusive individual/shared schedule modes
2026-12-06 | Tarannuma | Moved app-wide backend code into root folders, kept KD code in its section, and added feature boundary comments
2026-12-06 | Tarannuma | Fixed meal-hour card headings to always identify Breakfast, Lunch, and Kebab/Snack
2026-12-06 | Tarannuma | Made the meal category names prominent on each admin time-setting card
2026-12-06 | Tarannuma | Normalized legacy food category text when matching meal hours during checkout
2026-12-06 | Tarannuma | Replaced a crash on legacy food categories with a clear order-validation error
2026-12-06 | Tarannuma | Added KD admin meal-hour controls and enforced saved Bangladesh-time windows in student menus and payment orders
2026-12-06 | Tarannuma | Temporarily disabled KD category time gates so all menu items remain available for payment and UI testing
2026-12-06 | Tarannuma | Fixed unique pickup-token indexing for unpaid orders, added a one-time KD-only index sync script, and replaced deprecated Mongoose return options
2026-12-06 | Tarannuma | Normalized common local and international mobile-number formatting before sandbox checkout
2026-12-06 | Tarannuma | Clarified checkout validation errors so missing student details are identified before starting sandbox payment
2026-12-06 | Tarannuma | Replaced the demo payment with SSLCOMMERZ sandbox hosted checkout and server-side transaction validation; end-to-end sandbox test pending credentials and public callback URL
2026-12-06 | Tarannuma | Replaced service-pillar selection with random Pillar 6/12 pickup assignment and enforced Bangladesh-time menu cutoffs
2026-12-06 | Tarannuma | Kept the admin verification button disabled after a successful request to prevent duplicate submissions
2026-12-06 | Tarannuma | Isolated student and admin login state per browser tab so signing in as one role no longer changes another tab
2026-12-06 | Tarannuma | Allowed one email to have separate student and section-admin accounts by making user uniqueness role-aware
2026-12-06 | Tarannuma | Fixed section-admin approval flow so approval is recorded once and later logins do not require another CampusConnect approval
2026-12-06 | Tarannuma | Fixed student registration account-state checks: verified students are recognized as registered, partial student records can finish registration, and login requires a verified student account
2026-12-06 | Tarannuma | Fixed registration validation: student email codes accept any valid email and admin registration/login no longer require a minimum password length
2026-12-05 | Tarannuma | Shared auth fix applied: server requires JWT_SECRET, demo users seeded when missing, failed code emails no longer count toward the rate limit
2026-12-05 | Tarannuma | Diagnosed login/registration failures (missing JWT_SECRET, demo seed, rate limit counting failed sends, Gmail App Password); shared fix proposed, not applied
2026-12-05 | Tarannuma | Diagnosed student verification email failure as rejected SMTP authentication (EAUTH 535)
2026-12-05 | Tarannuma | Removed the duplicate password field from admin registration
2026-12-05 | Tarannuma | Added an explicit one-time reset for the configured CampusConnect admin password
2026-12-05 | Tarannuma | Corrected the local CC admin email setting; login retest is pending after backend restart
2026-12-05 | Tarannuma | Redirected CampusConnect and Khabar Dabar admins to their role-specific pages after login
2026-12-05 | Tarannuma | Restricted admin verification requests to Khabar Dabar and simplified the request form
2026-12-05 | Tarannuma | Added safe SMTP failure diagnostics to help troubleshoot student verification emails
2026-12-05 | Tarannuma | Replaced student Google sign-in with SMTP email codes and added opt-in, rate-limited demo login
2026-12-05 | Tarannuma | Section-admin registration now accepts non-GSuite email and requires CampusConnect approval
2026-12-05 | Tarannuma | Added shared login and Google student registration, section-admin approval, CampusConnect admin login, dashboard CTAs, and shared auth protection
2026-12-05 | Tarannuma | Added unique KD pickup tokens, student token display, staff verification, and verification-required completion
2026-12-05 | Tarannuma | Moved KD backend and client code into section folders, renamed models and collections, and mounted /api/khabar-dabar and /khabar-dabar
2026-12-05 | Tarannuma | Progress board rewritten around Sections and Modules 1-3 from Assignment 01
2026-12-04 | Tarannuma | MongoDB Atlas connection working; Modules 1 and 2 built end to end; demo payment step and confirmation screen
```

<!-- ================= END SECTION: KHABAR DABAR ================= -->

---

<!-- ================= SECTION: STUDY SECTION (owner: Talha Ali) ================= -->

## Section: Study Section (`st`, `study`)

**Owner:** Talha Ali  **Purpose:** academic help, consultation, and paid/unpaid requests. Features below are copied from Assignment 01; mark `[-]` with a reason for anything you cut.

### Module 1: Topic Posting, Browsing & Resolved Library
- [x] 1. Post a topic (title, description, course, tags, urgency, attachments), optionally anonymous (visible to moderators only), as Unpaid or Paid (live E2E verified via `/study` and `My topics`)
- [x] 2. Paid request: set a budget; restrict helpers by minimum trust rating (tag restriction removed per section decision; live API `minTrust` `403` rejection verified against Atlas)
- [x] 3. Browse topics and resolved answers; keyword search; filter by course, category, tag, request type, status (Open, In progress, Resolved, Closed) (live E2E verified)
- [x] 4. Suggest similar resolved topics while typing a title (keyword and tag matching, no AI) (live E2E verified with `"Dijkstra"`)
- [x] 5. Bookmark topics; open curated resources (notes, past questions) (live E2E verified with bookmark toggle & `SEED_ST` resources)

### Module 2: Answers, Helper Claims, Best Answer & Trust Rating
- [x] 1. "I can help" claim on a topic (helpers can apply on any Paid or Unpaid topic; poster views applicants and accepts one helper; in Paid only the accepted helper can answer; in Unpaid anyone can answer until one helper is accepted, after which only the accepted helper can answer) (live E2E verified including `My topics` -> `Accepted to help`)
- [x] 2. Post answers (text, code, files, links); upvote useful answers (live E2E verified: answer + code + upvote)
- [x] 3. Seeker marks one best answer: topic resolves; reputation points and badges (accepted answers only) (live E2E verified via `Mark best`)
- [x] 4. Trust score 0-100 with labels (New, Building, Trusted, Highly Trusted) and breakdown; mutual rating after a completed request, one per request (live E2E verified with 5-star rating)

### Module 3: Quotes, Escrow, Wallet & Disputes; Private Consultation, Booking & Notifications
- [x] Quotes: helpers send price and message; seeker compares and accepts one (others close; topic becomes Assigned) (live E2E verified via `/quotes`, `minTrust` `403`, and atomic `accept` -> `Assigned`)
- [ ] Paid request states: Open, Assigned, Funded, Delivered, Completed, Disputed, Refunded; escrow on SSLCOMMERZ hosted checkout matching Khabar Dabar's gateway pattern (built & unit-tested; live `/fund` returned clean `502` without reachable sandbox callback URL — live HTTPS callback E2E pending)
- [ ] Release to helper minus admin-set commission (settled from held SSLCOMMERZ escrow via atomic MongoDB transaction; built & unit-tested, live Atlas funded->release E2E pending SSLCOMMERZ callback)
- [ ] Balance, escrow and transaction history linked to requests (`StWallet`, `StTransaction`, `StSettings`, `#/wallet` UI; live `GET /wallet` and `GET /admin/commission` verified on Atlas; funded hold/release history E2E pending SSLCOMMERZ callback)
- [ ] Disputes with reason and evidence; admin resolves (full refund, split, release); lost dispute lowers trust (`StDispute`, `/topics/:id/disputes`, `/disputes`, `/disputes/:id/resolve`; unit-tested & live admin `GET /disputes` verified; funded dispute E2E pending SSLCOMMERZ callback)
- [x] Private consultation request; accept or decline; one-to-one chat with history (`StConsultation`, `StMessage`; live E2E verified: request -> accept -> send/get message against Atlas)
- [ ] Helper availability, slot booking, Google Calendar event with meeting link; reschedule/cancel updates it (`StAvailability`, `StBooking`; live E2E verified for `PUT/GET availability`, `POST booking`, `409` overlap lock, `reschedule`, `cancel`, graceful `calendarStatus: skipped`; live Google OAuth token E2E pending)
- [ ] In-app and SMS notifications (claims, quotes, replies, payments, sessions, reminders); delivery log; channels on/off (`StNotification`, `StNotificationLog`, `StProfile.notificationPrefs`; live E2E verified for inbox, read, read-all, prefs, and `sms:skipped_disabled` log; live external SMS send pending `ST_SMS_*` gateway credentials)

### Routes
| Method | Path | What it does | Who |
|---|---|---|---|
| POST | `/api/study/topics` | Post an unpaid or paid topic | logged-in user |
| GET | `/api/study/topics` | Browse, search, filter (course, category, tag, type, status), paginate | logged-in user |
| GET | `/api/study/topics/similar` | Suggest resolved topics by keyword & tag overlap | logged-in user |
| GET | `/api/study/topics/resolved` | Browse resolved library sorted by upvotes/recent | logged-in user |
| GET | `/api/study/topics/bookmarks` | List user's bookmarked topics | logged-in user |
| GET | `/api/study/topics/mine` | List topics posted by or assigned to the user | logged-in user |
| GET | `/api/study/topics/:id` | Get one topic (anonymous hidden except owner/moderator) | logged-in user |
| PUT | `/api/study/topics/:id` | Edit open/in-progress topic | topic owner |
| DELETE | `/api/study/topics/:id` | Delete non-resolved topic | topic owner |
| POST | `/api/study/topics/:id/bookmark` | Toggle bookmark on a topic | logged-in user |
| POST | `/api/study/topics/:id/apply` | Apply to help on an Unpaid topic | logged-in user |
| GET | `/api/study/topics/:id/applicants` | List applicants sorted by trust score | owner / moderator |
| PATCH | `/api/study/topics/:id/applicants/:appId/select` | Select helper for an Unpaid topic | topic owner |
| POST | `/api/study/topics/:id/quotes` | Submit helper price quote on Open Paid topic (checks `minTrust`) | logged-in user |
| GET | `/api/study/topics/:id/quotes` | List Paid topic quotes with helper trust & stats | owner / moderator |
| PATCH | `/api/study/topics/:id/quotes/:quoteId/accept` | Atomically accept one quote, close others, mark Assigned | topic owner |
| POST | `/api/study/topics/:id/fund` | Start SSLCOMMERZ hosted escrow funding for Assigned Paid topic | topic owner |
| POST | `/api/study/payments/sslcommerz/success` | Verify SSLCOMMERZ return & idempotently move topic to Funded | SSLCOMMERZ |
| POST | `/api/study/payments/sslcommerz/fail` | Record failed escrow checkout and return to topic | SSLCOMMERZ |
| POST | `/api/study/payments/sslcommerz/cancel` | Record cancelled escrow checkout and return to topic | SSLCOMMERZ |
| POST | `/api/study/payments/sslcommerz/ipn` | Server-to-server SSLCOMMERZ IPN validation for Study escrow | SSLCOMMERZ |
| PATCH | `/api/study/topics/:id/deliver` | Accepted helper marks a Funded Paid topic Delivered | accepted helper |
| PATCH | `/api/study/topics/:id/confirm-delivery` | Seeker confirms delivery (or auto-confirm after 72h) and atomically releases escrow minus commission | seeker / helper or admin after timeout |
| GET | `/api/study/wallet` | Return user's earned balance, held escrow balance, commission rate, and linked transactions | logged-in user |
| GET | `/api/study/admin/commission` | View active Study Section commission percentage | Study / Campus admin |
| PUT | `/api/study/admin/commission` | Update Study Section commission percentage (0-100%) | Study / Campus admin |
| GET | `/api/study/admin/sales` | Return Study escrow sales totals (`Transaction held` & `Transaction completed`) and transactions | Study / Campus admin |
| POST | `/api/study/topics/:id/disputes` | Raise dispute on Funded/Delivered topic and freeze escrow | seeker / accepted helper |
| GET | `/api/study/disputes` | List all disputes (Study / Campus admin) or own disputes (user) | logged-in user / Study admin |
| PATCH | `/api/study/disputes/:id/resolve` | Atomically resolve Open dispute (full_refund / partial_split / release) | Study / Campus admin |
| POST | `/api/study/consultations` | Send private consultation request to a helper (optional `topicId`) | logged-in user |
| GET | `/api/study/consultations` | List own incoming and outgoing consultations | seeker / helper |
| PATCH | `/api/study/consultations/:id/respond` | Accept or decline a Pending consultation | requested helper |
| GET | `/api/study/consultations/:id/messages` | View 1-to-1 chat history on Accepted consultation | seeker / helper |
| POST | `/api/study/consultations/:id/messages` | Send rate-limited 1-to-1 chat message on Accepted consultation | seeker / helper |
| GET | `/api/study/availability` | Get own availability windows or a helper's open slots (`?helperId=`) | logged-in user |
| PUT | `/api/study/availability` | Save helper's weekly/dated availability windows | logged-in helper |
| GET | `/api/study/bookings` | List booked sessions where user is seeker or helper | seeker / helper |
| POST | `/api/study/bookings` | Atomically book open slot & create Google Calendar event | seeker |
| PATCH | `/api/study/bookings/:id/reschedule` | Reschedule active booking & patch Google Calendar event | seeker / helper |
| PATCH | `/api/study/bookings/:id/cancel` | Cancel active booking & delete Google Calendar event | seeker / helper |
| GET | `/api/study/notifications` | Sync upcoming session reminders and list user's notifications | logged-in user |
| PATCH | `/api/study/notifications/:id/read` | Mark one notification as read | notification owner |
| PATCH | `/api/study/notifications/read-all` | Mark all unread notifications as read | logged-in user |
| GET | `/api/study/notifications/preferences` | Read channel toggles (`inApp`, `sms`), phone & SMS config flag | logged-in user |
| PUT | `/api/study/notifications/preferences` | Update channel toggles and optional SMS phone number | logged-in user |
| GET | `/api/study/notifications/logs` | View delivery status log (`sent`/`failed`/`skipped_disabled`) | logged-in user / admin |
| POST | `/api/study/topics/:id/claim` | Claim active help ("I can help") | eligible helper |
| POST | `/api/study/topics/:id/answers` | Post answer (text, code, files, links) | eligible helper |
| GET | `/api/study/topics/:id/answers` | List answers for a topic | logged-in user |
| PUT | `/api/study/answers/:id` | Edit own answer | answer author |
| DELETE | `/api/study/answers/:id` | Delete own non-best answer | answer author |
| POST | `/api/study/answers/:id/upvote` | Toggle upvote on another user's answer | logged-in user |
| PATCH | `/api/study/answers/:id/best` | Mark best answer, resolve topic, award reputation/badges | topic owner |
| POST | `/api/study/topics/:id/ratings` | Submit mutual 1-5 rating after resolution | seeker or best helper |
| GET | `/api/study/topics/:id/ratings` | Reveal ratings after both rate or 7 days | logged-in user |
| GET | `/api/study/users/:id/trust` | Get 0-100 trust score, label, breakdown, badges | logged-in user |
| GET | `/api/study/users/:id/ratings` | List ratings received by user | logged-in user |
| GET | `/api/study/resources` | Browse curated notes and past questions | logged-in user |
| POST | `/api/study/resources` | Add curated resource link | admin / campus_admin |
| DELETE | `/api/study/resources/:id` | Delete curated resource | admin / campus_admin |

### Data
`st_topics` (`StTopic`), `st_answers` (`StAnswer`), `st_applications` (`StApplication`), `st_quotes` (`StQuote`), `st_escrows` (`StEscrow`), `st_wallets` (`StWallet`), `st_transactions` (`StTransaction`; append-only ledger), `st_settings` (`StSettings`), `st_disputes` (`StDispute`), `st_consultations` (`StConsultation`), `st_messages` (`StMessage`), `st_availabilities` (`StAvailability`), `st_bookings` (`StBooking`), `st_notifications` (`StNotification`; partial unique reminder deduplication key), `st_notification_logs` (`StNotificationLog`), `st_ratings` (`StRating`), `st_resources` (`StResource`), `st_profiles` (`StProfile`; stores Study department, phone, notificationPrefs, reputation, badges, bookmarks, and trust stats linked to shared `User`).

### Pages (client) / Environment variables / Packages added
Pages: `client/src/sections/study/index.jsx` (`#/`, `#/resolved`, `#/resources`, `#/wallet`, `#/consultations`, `#/bookings`, `#/disputes`, `#/notifications`, `#/new`, `#/topics/:id`, `#/topics/:id/edit`, `#/topics/:id/applicants`).
Environment variables: `SEED_ST`, `ST_SSLCOMMERZ_STORE_ID`, `ST_SSLCOMMERZ_STORE_PASSWORD`, `ST_SSLC_LIVE`, `ST_PUBLIC_API_URL`, `ST_COMMISSION_PERCENT`, `ST_AUTO_CONFIRM_HOURS`, `ST_GOOGLE_CALENDAR_ID`, `ST_GOOGLE_TIMEZONE`, `ST_GOOGLE_ACCESS_TOKEN`, `ST_GOOGLE_CLIENT_ID`, `ST_GOOGLE_CLIENT_SECRET`, `ST_GOOGLE_REFRESH_TOKEN`, `ST_SMS_API_URL`, `ST_SMS_API_KEY`, `ST_SMS_SENDER_ID`, `ST_REMINDER_HOURS`.
Packages added: none.

### Where to change
| I want to change... | Files |
|---|---|
| Courses, categories, urgencies, statuses, trust labels | `backend/config/study/constants.js`, `client/src/sections/study/utils.js` |
| Dedicated Study SSLCOMMERZ settings | `backend/config/study/payment-settings.js` |
| Topic schema, validation, browsing, anonymity | `models/topic.model.js`, `controllers/topic.controller.js`, `utils/serialize.js`, `components/Browse.jsx`, `components/BrowseSearchBar.jsx`, `components/BrowseFilters.jsx`, `components/ConsultationFilterPanel.jsx`, `components/TopicPreviewCard.jsx`, `components/TopicSidebar.jsx` |
| Similar resolved suggestions, bookmarks, resolved library | `controllers/topic-library.controller.js`, `components/SimilarSuggestions.jsx`, `components/PostTopic.jsx`, `components/TopicDetailsFields.jsx`, `components/ResolvedLibrary.jsx` |
| Curated notes and past questions | `models/resource.model.js`, `controllers/resource.controller.js`, `routes/resource.routes.js`, `components/Resources.jsx` |
| Claims, applications, answers, upvotes, best answer | `controllers/application.controller.js`, `controllers/answer.controller.js`, `controllers/answer-actions.controller.js`, `components/TopicApplicants.jsx`, `components/AnswerForm.jsx`, `components/AnswerItem.jsx`, `components/Applicants.jsx` |
| Paid quotes, comparison & acceptance | `models/quote.model.js`, `controllers/quote.controller.js`, `components/QuoteForm.jsx`, `components/TopicQuotes.jsx`, `components/shared.jsx` (`StatusPill`) |
| SSLCOMMERZ hosted escrow funding & callbacks | `config/payment-settings.js`, `models/escrow.model.js`, `controllers/payment.controller.js`, `controllers/payment-callback.controller.js`, `routes/payment.routes.js`, `components/EscrowPanel.jsx` |
| Delivery submission, confirmation & commission release | `controllers/delivery.controller.js`, `utils/ledger.js`, `models/settings.model.js`, `components/DeliveryControls.jsx`, `components/AdminCommissionCard.jsx` |
| Wallet balance, escrow holds & atomic transaction ledger | `models/wallet.model.js`, `models/transaction.model.js`, `utils/ledger.js`, `controllers/wallet.controller.js`, `routes/wallet.routes.js`, `routes/admin.routes.js`, `components/WalletLedger.jsx`, `components/StudyTabs.jsx` |
| Disputes & admin escrow resolution | `models/dispute.model.js`, `utils/dispute-ledger.js`, `controllers/dispute.controller.js`, `routes/dispute.routes.js`, `components/DisputeForm.jsx`, `components/DisputeResolveForm.jsx`, `components/Disputes.jsx` |
| Private consultations & 1-to-1 chat | `models/consultation.model.js`, `models/message.model.js`, `controllers/consultation.controller.js`, `routes/consultation.routes.js`, `components/ConsultationModal.jsx`, `components/ConsultationChat.jsx`, `components/Consultations.jsx`, `components/HelperCard.jsx` |
| Availability, slot booking & Google Calendar | `models/availability.model.js`, `models/booking.model.js`, `utils/booking-slots.js`, `utils/google-calendar.js`, `controllers/availability.controller.js`, `controllers/booking.controller.js`, `routes/availability.routes.js`, `routes/booking.routes.js`, `components/AvailabilityEditor.jsx`, `components/SlotBookingModal.jsx`, `components/BookingsList.jsx`, `components/BookingSessions.jsx` |
| In-app & SMS notifications, reminders & delivery log | `models/notification.model.js`, `models/notification-log.model.js`, `models/profile.model.js`, `utils/notify.js`, `utils/reminders.js`, `controllers/notification.controller.js`, `routes/notification.routes.js`, `components/Notifications.jsx`, `components/NotificationPrefs.jsx`, `components/NotificationLogs.jsx`, `components/StudyTabs.jsx` |
| Posting & answer rate limiting | `utils/rate-limit.js`, `routes/topic.routes.js` |
| Trust score formula and mutual ratings | `utils/trust.js`, `controllers/rating.controller.js`, `controllers/user.controller.js`, `components/RatingPanel.jsx`, `components/MyTrustCard.jsx`, `components/HelperCard.jsx`, `components/ProfileTrigger.jsx`, `components/UserProfileModal.jsx` |
| Study profile stats and bookmarks | `models/profile.model.js`, `utils/profile.js` |
| Study API calls, Postman, and section mounts | `client/src/sections/study/api.js`, `backend/routes/study/index.js`, `backend/server.js`, `client/src/sections/study/index.jsx`, `client/src/App.jsx`, `docs/study/postman/study.postman_collection.json` |

### Known issues and open decisions
- Per `docs/instruction.md`, `module 1/` was adapted into Study backend layer folders (`backend/{config,controllers,models,routes,seeds,utils,tests}/study/`) and `client/src/sections/study/` using existing shared auth, shared MongoDB, `St`/`st_` prefixes, one React component per file, and zero new npm packages.
- Unpaid topics allow any non-owner to apply to help and allow everyone (except owner) to answer until the poster accepts one applicant, after which only the accepted helper can answer. Paid topics allow only one accepted applicant (checking `minTrust`) to answer, locked atomically with `selectedHelpers: { $size: 0 }`.
- Confirmed FN 2.3 reputation rule: `markBestAnswer` awards 15 reputation points for accepted best answers only (upvotes alone do not grant reputation, and `upvoteCount > 0` is not required to earn best-answer points when a poster clicks `Mark best`).
- Topic creation (10 req / 10 min) and answer posting (20 req / 10 min) use per-user in-memory sliding-window rate limiting in `utils/rate-limit.js`.
- Helper tag restriction on paid requests was removed per section owner decision; `minTrust` remains enforced.
- Final pre-PR audit (2026-12-19): 114 Study files checked (`0` non-test files >150 lines, `0` `console.log`, `0` cross-section imports, `0` hardcoded secrets, all backend files have `FEATURE START/END` comments). All `57/57` backend tests pass (`34/34` Study tests), `client` `npm run build` succeeds, `docs/study/postman/study.postman_collection.json` now covers all `60` Study endpoints, and `29/29` live API E2E assertions passed against `localhost:1798` + MongoDB Atlas.
- Remaining external/manual verification: SSLCOMMERZ live sandbox HTTPS callback E2E (funded → delivered → release/dispute/refund), Google Calendar live OAuth sync (`ST_GOOGLE_*`), live SMS gateway delivery (`ST_SMS_*`), interactive browser restart reload check, and Atlas GUI screenshots if requested by the team.

### Changelog (newest first)
```text
2026-12-26 | Talha | Made Study browse & resolved filters collapsible dropdowns, unified Tag with course code (removed duplicate filters), added separate Consultation Meeting filter dropdown (`consultation=available`), added clickable `ProfileTrigger`/`UserProfileModal` (trust rating, reviews & consultation/booking actions), and updated dispute resolution UI to 3 explicit options (`Helper is right`, `Poster is right`, `Dissolve into X : Y %`)
2026-12-22 | merged_project | Scoped `canViewPrivateTopicMeta` to Study/Campus admins (plus moderators) and added direct admin `Review & Resolve` links on open dispute banners (`DisputeForm.jsx`) and Study Sales (`CampusAdminSales.jsx`)
2026-12-22 | merged_project | Locked Paid topic answers until escrow is funded and the helper marks work Delivered (`getAnswerVisibility` in `answer.controller.js`, locked banner in `TopicDetail.jsx`, upvote guard in `answer-actions.controller.js`, and unit tests); accepted helper can still draft answers before funding
2026-12-22 | merged_project | Fixed Study transaction bugs: wired 72h auto-confirm interval in `server.js`, scoped commission & dispute admin checks to Study/Campus admin, reconciled `partial_split` totals & table columns in Admin Sales, guarded `markBestAnswer` on Paid escrow states, and allowed Study section admins to open `/campus-admin?view=sales&section=study`
2026-12-22 | merged_project | Connected Study Section escrow sales (`Transaction held` & `Transaction completed`) to CampusAdmin dashboard and CampusAdminSales via `GET /api/study/admin/sales`
2026-12-21 | merged_project | Moved Study backend files into layer folders (`backend/{config,controllers,models,routes,seeds,utils,tests}/study/`), included local Study bug fixes (BUG-1 to BUG-7), and updated Study docs & tests (37 Study / 60 total backend tests)
2026-12-19 | Talha | Final pre-PR verification: audited all 114 Study files, ran 57/57 backend tests & client build, passed 29/29 live E2E API assertions against Atlas (minTrust 403, quotes, consultation/chat, availability/booking/overlap/reschedule/cancel, notifications/prefs/logs), generated 60-endpoint Postman collection, and updated docs/study/STUDY_GUIDE.md & Feature_Analysis_Talha_Ali.txt
2026-12-19 | Talha | Implemented FN 4.3 (In-App & SMS Notifications, Reminders & Delivery Log): added StNotification/st_notifications, StNotificationLog/st_notification_logs, StProfile.notificationPrefs & phone, utils/notify.js (built-in fetch + ST_SMS_* env vars), deduplicated session reminders (utils/reminders.js), event hooks across claims/quotes/replies/escrow/disputes/consultations/bookings, /notifications routes, Alerts bell tab with unread badge, #/notifications UI (Inbox, Channel toggles, Delivery log), and unit tests
2026-12-19 | Talha | Implemented FN 4.2 (Availability, Slot Booking & Google Calendar): added StAvailability/st_availabilities, StBooking/st_bookings (with partial unique conflict lock), Google Calendar REST helper via ST_GOOGLE_* env vars (graceful fallback), /availability & /bookings endpoints, AvailabilityEditor, SlotBookingModal, BookingsList & #/bookings UI, and unit tests
2026-12-19 | Talha | Implemented FN 4.1 (Private Consultation Request & 1-to-1 Chat): added StConsultation/st_consultations, StMessage/st_messages, /consultations CRUD + accept/decline + rate-limited messages, Request Consultation modal on HelperCard, Consultations tab & ConsultationChat UI, and unit tests
2026-12-19 | Talha | Implemented FN 3.5 (Disputes & Admin Resolution): added StDispute/st_disputes, dispute-ledger.js atomic settlement helper, /topics/:id/disputes, /disputes, /disputes/:id/resolve (full_refund / partial_split / release + lostDisputes trust penalty), Raise Dispute form, Disputes tab & Admin resolution UI, and unit tests
2026-12-19 | Talha | Implemented FN 3.3 (Delivery & Commission Release) and FN 3.4 (Balance, Escrow & Atomic Transaction Ledger, NFN 2): added StWallet/StTransaction/StSettings, atomic mongoose session ledger helper, confirmEscrowFunding hold hook, /deliver & /confirm-delivery (+ 72h auto-confirm), /wallet, /admin/commission, DeliveryControls, WalletLedger & AdminCommissionCard UI, and unit tests
2026-12-18 | Talha | Implemented Study SSLCOMMERZ hosted escrow funding (StEscrow/st_escrows, /topics/:id/fund, SSLCOMMERZ callbacks, EscrowPanel UI) following Khabar Dabar's self-contained SSLCOMMERZ pattern with no new payment method
2026-12-18 | Talha | Implemented Study Quotes (StQuote/st_quotes, POST/GET/accept routes, QuoteForm & TopicQuotes UI) and PAID_STATUSES workflow prep (Open->Assigned->Funded->Delivered->Completed->Disputed->Refunded)
2026-12-18 | Talha | Hardened selectApplicant with atomic selectedHelpers $size:0 lock, added per-user in-memory rate limiting on topic/answer POST routes, confirmed FN 2.3 accepted-best-answer reputation rule, and expanded unit tests
2026-12-08 | Talha | Added docs/study/postman/study.postman_collection.json, split PostTopic/Browse into TopicDetailsFields.jsx and BrowseSearchBar.jsx (<=150L), fixed mobile header wrap in index.jsx, and updated Module 1/2 E2E verification status
2026-12-08 | Talha | Split Study controllers/components to <=150 lines, removed nested ternaries, and added docs/study/README.md per docs/instruction.md
2026-12-08 | Talha | Included accepted-to-help topics in My topics and added Accepted to help badge on topic cards
2026-12-08 | Talha | Updated Paid/Unpaid helper application and single-helper selection rules with inline poster applicant picker on TopicDetail
2026-12-08 | Talha | Implemented Study Section Module 1 & Module 2 under backend/sections/study and client/src/sections/study (including curated resources, category filter, unpaid direct claim/answer, answer files/edit/delete/upvote, best answer, trust score, mutual rating, and isolated ST_SSLCOMMERZ_* config)
```

<!-- ================= END SECTION: STUDY SECTION ================= -->

---

<!-- ================= SECTION: MATES & MOBILITY (owner: Mehedi Hasan Jibon) ================= -->

## Section: Mates & Mobility (`mm`, `mates-mobility`)

**Owner:** Mehedi Hasan Jibon  **Purpose:** transport, restaurant, roommate and housemate matching. Features below are copied from Assignment 01; mark `[-]` with a reason for anything you cut.

### Module 1: Mate Request Posting
- [x] 1. Post a mate request in one of four categories: Transport, Restaurant, Roommate, Housemate
- [x] 2. Record why, when, where, number of mates needed, requirements (gender preference, department, budget, habits) and who accompanies whom
- [x] 3. Poster edits, closes or deletes their own posts; closed or expired posts stop appearing in listings

### Module 2: Browse, Filter & Map View
- [x] 1. Browse and filter by category, date, area, budget, seats or rooms left
- [x] 2. Google Maps for pickup, destination, restaurant or housing; posts on a map; distance from the user's chosen area
- [x] 3. Rule-based match score (profile vs requirements: time, area, budget, habits); plain formula, no AI

### Module 3: Join Requests, Matching & Chat; Meetup Completion, Ratings & Safety Reports
- [x] Send a join request with a short message
- [x] Poster accepts or declines; accepted users join the match group; seat count updates
- [x] Private chat for matched users; contact details hidden until accepted
- [x] Poster marks the request Completed; matched users confirm participation
- [x] Participants rate each other (1-5 stars, comment); average rating on profiles
- [x] Report a post or user with a reason; admin reviews, removes posts or suspends accounts
- [x] In-app notifications (join requests, accepted/declined, meetup reminders)

### Routes
| Method | Path | What it does | Who |
|---|---|---|---|
| GET | `/api/mates-mobility/areas` | List Dhaka and BRACU area coordinates | logged-in user |
| GET / PUT | `/api/mates-mobility/profile` | Get or save current user's matching profile and contact info | logged-in user |
| GET | `/api/mates-mobility/profiles/:userId` | Public profile and average rating summary | logged-in user |
| GET | `/api/mates-mobility/posts` | Browse/filter active posts or `scope=mine` / `scope=joined`; `scope=admin` lists non-removed posts | logged-in user / Mates or Campus admin |
| POST | `/api/mates-mobility/posts` | Create a new mate request | logged-in user |
| GET / PUT / DELETE | `/api/mates-mobility/posts/:id` | Read one post, edit own post, or delete own post | logged-in user / poster |
| PATCH | `/api/mates-mobility/posts/:id/close` | Close own post so it leaves active listings | poster |
| PATCH | `/api/mates-mobility/posts/:id/complete` | Mark meetup Completed | poster |
| PATCH | `/api/mates-mobility/posts/:id/confirm-participation` | Confirm participation after completion | accepted mate |
| GET / POST | `/api/mates-mobility/posts/:id/join-requests` | List incoming requests (poster) or send join request | poster / logged-in user |
| GET | `/api/mates-mobility/join-requests/mine` | List join requests sent by current user | logged-in user |
| PATCH | `/api/mates-mobility/join-requests/:id/respond` | Accept or decline a pending join request | poster |
| GET / POST | `/api/mates-mobility/posts/:id/messages` | Private match group chat for poster + accepted mates | matched participants |
| GET / POST | `/api/mates-mobility/posts/:id/ratings` | View or submit 1-5 star ratings after completion | matched participants |
| GET / POST | `/api/mates-mobility/reports` | Submit a safety report (user) or list all reports (admin) | logged-in user / admin |
| PATCH | `/api/mates-mobility/reports/:id/resolve` | Dismiss report, remove post, or suspend MM account | admin |
| GET | `/api/mates-mobility/notifications` | List notifications + auto-generated meetup reminders | logged-in user |
| PATCH | `/api/mates-mobility/notifications/:id/read` | Mark one notification read | logged-in user |
| PATCH | `/api/mates-mobility/notifications/read-all` | Mark all notifications read | logged-in user |

### Data
- `mm_profiles` (`MmProfile`): student preferences, habits, contact details, `avgRating`, `ratingCount`
- `mm_posts` (`MmPost`): mate requests across Transport/Restaurant/Roommate/Housemate with `acceptedUsers`
- `mm_join_requests` (`MmJoinRequest`): join requests with status (`Pending`, `Accepted`, `Declined`)
- `mm_messages` (`MmMessage`): private chat messages for matched participants
- `mm_ratings` (`MmRating`): 1-5 star participant reviews linked to completed posts
- `mm_reports` (`MmReport`): safety reports against posts or users
- `mm_suspensions` (`MmSuspension`): section-level account suspensions managed by admins
- `mm_notifications` (`MmNotification`): join request, match, chat, completion, moderation, and reminder alerts

### Pages (client) / Environment variables / Packages added
- **Pages:** `client/src/sections/mates-mobility/index.jsx` with tabs for Browse, Map View, Post Request (Create/Edit), My Matches, Alerts, Profile, and Admin Moderation (`PostDetailModal` and `PublicProfileModal` for details, join requests, contact reveal, private chat, completion, ratings, public reviews, and reporting).
- **Environment variables:** `SEED_MM` (`false` by default in `backend/.env.example`; optional demo posts seed); client optional `VITE_GOOGLE_MAPS_API_KEY` (in `client/.env.example`, enables live Google Maps JS & Places Autocomplete with automatic fallback).
- **Packages added:** None (uses existing `express`, `mongoose`, `react`, `tailwindcss`).

### Where to change
| I want to change... | Files |
|---|---|
| Categories, Dhaka area coordinates, or match score formula | `backend/config/mates-mobility/constants.js` |
| Mate post fields, validation, filters, edit/close/delete | `backend/models/mates-mobility/post.model.js`, `backend/controllers/mates-mobility/post.controller.js`, `client/src/sections/mates-mobility/components/PostForm.jsx` |
| Map pin layout, Google Maps JS/Places loader, or directions links | `client/src/sections/mates-mobility/components/MapBoard.jsx`, `client/src/sections/mates-mobility/googleMapsLoader.js`, `client/src/sections/mates-mobility/constants.js` |
| Join requests, seat decrement, completion, confirmation | `backend/controllers/mates-mobility/join.controller.js`, `backend/models/mates-mobility/join-request.model.js`, `client/src/sections/mates-mobility/components/PostDetailModal.jsx` |
| Contact detail hiding and private match chat | `backend/controllers/mates-mobility/helpers.js`, `backend/controllers/mates-mobility/chat.controller.js`, `backend/models/mates-mobility/message.model.js`, `client/src/sections/mates-mobility/components/MatchChatBox.jsx` |
| Participant ratings, public reviews modal, and profile averages | `backend/controllers/mates-mobility/rating.controller.js`, `backend/models/mates-mobility/rating.model.js`, `client/src/sections/mates-mobility/components/RatingAndReportBox.jsx`, `client/src/sections/mates-mobility/components/PublicProfileModal.jsx` |
| Safety reports and admin moderation / suspension | `backend/controllers/mates-mobility/report.controller.js`, `backend/models/mates-mobility/report.model.js`, `backend/models/mates-mobility/suspension.model.js`, `client/src/sections/mates-mobility/components/AdminModeration.jsx` |
| In-app notifications and meetup reminders | `backend/controllers/mates-mobility/notification.controller.js`, `backend/models/mates-mobility/notification.model.js`, `client/src/sections/mates-mobility/components/NotificationsPanel.jsx` |
| User matching profile preferences | `backend/controllers/mates-mobility/profile.controller.js`, `backend/models/mates-mobility/profile.model.js`, `client/src/sections/mates-mobility/components/ProfilePanel.jsx` |
| Section mount points | `backend/routes/mates-mobility/index.js`, `backend/server.js`, `client/src/sections/mates-mobility/index.jsx`, `client/src/App.jsx` |

### Known issues and open decisions
- Map View uses preset BRACU/Dhaka coordinates + custom latitude/longitude inputs, an interactive board with Haversine distance (`km`), embedded Google Maps (`output=embed`), and direct Google Maps search/directions links so it works reliably without requiring a paid Google Maps JS API key.
- Account suspension from safety reports is stored in `mm_suspensions` rather than modifying the shared `User` model, blocking suspended users from Mates & Mobility posting/joining without touching shared login code.
- Mates moderation and `scope=admin` access are limited to `campus_admin` or `admin` with `section === "mates-mobility"`, syncing with `CampusNavigation`, `CampusAdmin`, `CampusAdminSales`, and `CampusModeration`.

### Changelog (newest first)
```text
2026-12-19 | Mehedi Hasan Jibon | Synced with latest main, CampusNavigation, CampusAdmin, CampusAdminSales, and CampusModeration; added scope=admin, section-scoped admin checks, URL tab sync, area filter datalist, and live chat refresh
2026-12-08 | Mehedi Hasan Jibon | Ranked browse posts by matchScore descending, added clickable PublicProfileModal, added optional VITE_GOOGLE_MAPS_API_KEY Places/Map loader with fallback, and added docs/mates-mobility overview & Postman collection
2026-12-08 | Mehedi Hasan Jibon | Built complete Mates & Mobility Modules 1-3 (posts, filters, map & distance, match scoring, join requests, private chat, completion, ratings, safety moderation, notifications), mounted routes/UI, and verified against MongoDB Atlas
```

<!-- ================= END SECTION: MATES & MOBILITY ================= -->

---

<!-- ================= SECTION: BUSINESS SECTION (owner: Shah Ma Saiyara Srija) ================= -->

## Section: Business Section (`bz`, `business`)

**Owner:** Shah Ma Saiyara Srija  **Purpose:** student and campus business listings, inquiries, cash orders, analytics, and reviews. Overview: [`docs/business/overview.md`](business/overview.md). Postman collection: [`docs/business/postman/business.postman_collection.json`](business/postman/business.postman_collection.json).

### Module 1: Business Profile & Listing Management
- [x] 1. Verified user creates/edits a business profile (name, category, description, contact, operating hours, logo)
- [x] 2. Owner adds, updates, deletes product or service listings; marks Available or Unavailable; price, images, description, stock
- [x] 3. Admin approves or rejects (with reason) new business profiles before they appear publicly (both in Business Approvals tab and shared `/campus-admin`)

### Module 2: Discovery, Inquiry & Reviews
- [x] 1. Search businesses and items by keyword; filter by category, price range, rating
- [x] 2. Send an inquiry to a business owner about an item; view and reply in the thread; close thread
- [x] 3. After an order is Completed, the buyer gives a 1-5 star rating and short review; each business shows its average rating

### Module 3: Orders & Status Tracking; Analytics & Email Notifications
- [x] Place an order (single-business cart, quantity, preferred pickup or delivery place and time, payment method)
- [x] Owner moves orders through Pending, Accepted, Ready, Completed or Cancelled; buyer sees live status
- [x] Stock decreases atomically when an order is accepted and is restored when cancelled after acceptance
- [x] Chart.js charts (orders by day or month, revenue, top-selling items, rating trends) with date filters
- [ ] Gmail API emails: new orders and inquiries (to owner); accepted, ready, completed, cancelled (to buyer) (implemented via `backend/utils/gmail.js` OAuth2 flow; live send requires `GMAIL_*` credentials in `backend/.env`)

### Routes
| Method | Path | What it does | Who |
|---|---|---|---|
| GET | `/api/business/categories` | Category list for forms and filters | logged-in user |
| POST | `/api/business/businesses` | Create business profile (`status: pending`) | logged-in user |
| GET | `/api/business/businesses/mine` | List current user's businesses | logged-in user |
| GET | `/api/business/businesses` | Search approved businesses | logged-in user |
| GET | `/api/business/businesses/:id` | Read one business profile | logged-in user |
| PUT | `/api/business/businesses/:id` | Edit business (returns status to `pending`) | owner |
| POST | `/api/business/businesses/:businessId/products` | Add product/service to approved business | owner |
| GET | `/api/business/businesses/:businessId/products` | List products (owner sees all; others see available) | logged-in user |
| GET | `/api/business/products` | Search available products (keyword, category, price, rating) | logged-in user |
| PUT | `/api/business/products/:id` | Edit product | owner |
| PATCH | `/api/business/products/:id/availability` | Mark product Available / Unavailable | owner |
| DELETE | `/api/business/products/:id` | Delete product | owner |
| GET | `/api/business/businesses/:businessId/reviews` | List reviews for a business | logged-in user |
| POST | `/api/business/reviews` | Review a completed order (1-5 stars) | buyer |
| GET | `/api/business/admin/pending` | List pending business approvals | Business / Campus admin |
| PATCH | `/api/business/admin/:id/approve` | Approve pending business | Business / Campus admin |
| PATCH | `/api/business/admin/:id/reject` | Reject pending business (requires `rejectionReason`) | Business / Campus admin |
| POST | `/api/business/inquiries` | Send an inquiry to a business | logged-in user |
| GET | `/api/business/inquiries` | List inquiries (`?box=sent` or `?box=received`) | logged-in user |
| GET | `/api/business/inquiries/:id` | Read one inquiry thread | customer / owner |
| POST | `/api/business/inquiries/:id/replies` | Reply to an inquiry thread | customer / owner |
| PATCH | `/api/business/inquiries/:id/close` | Close an inquiry thread | customer / owner |
| POST | `/api/business/orders` | Place order (server re-reads prices & stock) | logged-in user |
| GET | `/api/business/orders` | List orders (`?box=sent` or `?box=received`) | logged-in user |
| PATCH | `/api/business/orders/:id/status` | Move order status & adjust stock atomically | owner |
| GET | `/api/business/analytics` | Chart.js analytics (`?businessId=&from=&to=&groupBy=day|month`) | owner |

### Data
- `bz_businesses` (`BzBusiness`): business profiles, status (`pending`/`approved`/`rejected`), contact, operating hours, logo, average rating
- `bzproducts` (`BzProduct`): product/service listings (note: collection name lacks underscore; do not rename if Atlas data exists)
- `bz_inquiries` (`BzInquiry`): customer-to-owner inquiry threads and replies
- `bz_orders` (`BzOrder`): orders, line items, pickup/delivery details, status lifecycle
- `bz_reviews` (`BzReview`): 1-5 star ratings and reviews linked to completed orders

### Pages (client) / Environment variables / Packages added
- **Pages / Components:** `client/src/sections/business/index.jsx` (`browse`, `cart`, `my-orders`, `inquiries`, `my-business`, `business-orders`, `analytics`, `approvals` tabs) with 28 components under `client/src/sections/business/components/` (`AdminApprovals`, `AnalyticsCharts`, `AnalyticsPanel`, `BrowsePanel`, `BusinessCard`, `BusinessDetail`, `BusinessForm`, `CartPanel`, `FilterBar`, `ImageInput`, `InquiriesPanel`, `InquiryForm`, `InquiryThread`, `MessageBanner`, `MyBusinessPanel`, `MyOrders`, `OrderCard`, `OwnerOrders`, `OwnerProducts`, `Picture`, `ProductCard`, `ProductForm`, `ReviewForm`, `ReviewList`, `SectionTabs`, `StarRating`, `StatusBadge`, `StatusSteps`).
- **Environment variables:** `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`, `GMAIL_REFRESH_TOKEN`, `GMAIL_USER` (in `backend/.env.example`).
- **Packages added (client):** `chart.js` (`^4.5.1`), `react-chartjs-2` (`^5.3.1`).

### Where to change
| I want to change... | Files |
|---|---|
| Categories, order statuses & allowed transitions, limits | `backend/config/business/constants.js`, `client/src/sections/business/constants.js` |
| Business profiles & search | `backend/models/business/business.model.js`, `backend/controllers/business/business.controller.js`, `backend/routes/business/business.routes.js`, `client/src/sections/business/components/BusinessForm.jsx`, `BusinessCard.jsx`, `BusinessDetail.jsx`, `MyBusinessPanel.jsx` |
| Admin business approval & rejection | `backend/controllers/business/admin.controller.js`, `backend/controllers/business/helpers.js`, `client/src/sections/business/components/AdminApprovals.jsx`, `client/src/shared/CampusAdmin.jsx` |
| Product listings & search | `backend/models/business/product.model.js`, `backend/controllers/business/product.controller.js`, `backend/controllers/business/product-input.js`, `backend/routes/business/product.routes.js`, `client/src/sections/business/components/ProductForm.jsx`, `ProductCard.jsx`, `OwnerProducts.jsx`, `FilterBar.jsx`, `BrowsePanel.jsx` |
| Inquiries & reply threads | `backend/models/business/inquiry.model.js`, `backend/controllers/business/inquiry.controller.js`, `backend/routes/business/inquiry.routes.js`, `client/src/sections/business/components/InquiryForm.jsx`, `InquiriesPanel.jsx`, `InquiryThread.jsx` |
| Reviews & average rating | `backend/models/business/review.model.js`, `backend/controllers/business/review.controller.js`, `client/src/sections/business/components/ReviewForm.jsx`, `ReviewList.jsx`, `StarRating.jsx` |
| Cart, orders, status & stock | `backend/models/business/order.model.js`, `backend/controllers/business/order.controller.js`, `backend/controllers/business/order-status.controller.js`, `backend/routes/business/order.routes.js`, `client/src/sections/business/components/CartPanel.jsx`, `MyOrders.jsx`, `OwnerOrders.jsx`, `OrderCard.jsx`, `StatusBadge.jsx`, `StatusSteps.jsx` |
| Analytics charts | `backend/controllers/business/analytics.controller.js`, `client/src/sections/business/components/AnalyticsPanel.jsx`, `AnalyticsCharts.jsx` |
| Gmail API notifications | `backend/utils/gmail.js`, `backend/controllers/business/helpers.js` (`sendEmailSafely`) |
| Demo data seed & script | `backend/seeds/business/seed.js`, `seed-activity.js`, `seed-data.js`, `backend/scripts/business/seed-demo.js` |
| Section mounts & API helper | `backend/routes/business/index.js`, `backend/server.js`, `client/src/sections/business/api.js`, `client/src/sections/business/index.jsx`, `client/src/App.jsx` |

### Known issues and open decisions
- `BzProduct` uses collection name `"bzproducts"` (missing underscore); keep as-is unless migrating existing Atlas documents.
- `CampusNavigation.jsx` Business links pass `?tab=explore` / `?tab=discover` / `?tab=mine` / `?tab=admin`, which `BusinessSection` currently ignores (always opens default `browse` tab).
- Gmail API notifications require valid `GMAIL_*` OAuth2 credentials in `backend/.env`; failures are caught cleanly by `sendEmailSafely` so orders/inquiries never break.
- Admin access is now section-scoped on both backend (`helpers.js`) and client (`index.jsx` + `App.jsx`), and `CampusAdmin` sends a required `rejectionReason` when rejecting a business.

### Changelog (newest first)
```text
2026-12-22 | merged_project | Documented Business Section routes, models, components, env vars, packages, Where-to-change table, and known issues in docs/module.md
2026-12-21 | merged_project | Moved Business backend files into layer folders (`backend/{config,controllers,models,routes,seeds,scripts}/business/`), fixed CampusAdmin `/business/products` & rejection-reason integration, and scoped Business admin checks
2026-12-20 | Shah Ma Saiyara Srija | Pinterest design, demo data with photos (`bz: Pinterest design, demo data with photos`)
2026-12-20 | Shah Ma Saiyara Srija | Completed Business Section Modules 1-3 (`bz: complete Business Section modules 1-3`)
```

<!-- ================= END SECTION: BUSINESS SECTION ================= -->
