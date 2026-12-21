> **Note (2026-12-22, `merged_project`):** This overview was recovered from Git history (commit `1073145`, dated 4 December 2026) so every section has a `docs/<slug>/overview.md` inside `merged_project`. Some progress statuses and folder paths below reflect that earlier snapshot — see [`docs/module.md`](../module.md) and [`docs/instruction.md`](../instruction.md) for the current `merged_project` status, SSLCOMMERZ/POS updates, and layer-based backend layout (`backend/{config,controllers,models,routes,seeds,scripts,tests}/khabar-dabar/`).

---

# CampusConnect -- Khabar Dabar

## Detailed Module Specifications, Implementation Progress, API Reference, and Responsive UI/UX Plan

**Course:** CSE471 -- System Analysis and Design\
**Project:** CampusConnect\
**Assigned section:** Khabar Dabar -- Canteen Pre-order & Takeaway\
**Group:** 6\
**Last updated:** 4 December 2026\
**Backend status:** Express.js API, modular structure, connected to MongoDB Atlas
**Database status:** MongoDB Atlas connected (Mongoose)

------------------------------------------------------------------------

## Status at a Glance (updated 4 December 2026)

| Module | Backend | Student UI | Admin UI | Overall |
|---|---|---|---|---|
| Module 1: Station & Menu Management | Done (MongoDB) | Done | Done | **Implemented**, final Postman evidence pending |
| Module 2: Food Pre-ordering & Order Management | Done (MongoDB) | Done (cart, checkout, order details, your orders) | Done (incoming orders, status updates) | **Implemented**, final Postman evidence pending |
| Module 3: Payment, Confirmation & Pickup Verification | Partly (payment method recorded as simulated) | Partly (simulated payment step, confirmation screen) | Not started (token verification) | **In progress**: pickup token and verification still to do |

Cross-cutting: MongoDB Atlas is connected. The code still has to be merged into the shared CampusConnect codebase (see section 6.9 and `instruction.md`).

------------------------------------------------------------------------

## 1. Project Context

CampusConnect is a verified-only campus web application with four main
sections:

1.  **Khabar Dabar:** Canteen pre-order and takeaway across campus
    stations.
2.  **Study Section:** Academic help, consultation, and student
    requests.
3.  **Mates & Mobility:** Transport, restaurant, roommate, and housemate
    matching.
4.  **Business Section:** Student and campus business listings.

This document describes the Khabar Dabar section, including its selected
functional modules, implementation progress, APIs, and responsive
customer-side design.

Khabar Dabar allows students to browse food offered at campus canteen
stations, identify the correct collection point, place orders in
advance, select a pickup time, and collect their orders. Canteen staff
manage food listings, availability, and order preparation.

## 2. Actors and Platform Context

CampusConnect contains four connected sections in one platform:

1. Khabar Dabar – canteen pre-order and takeaway.
2. Study Section – academic help and student requests.
3. Mates & Mobility – transport, restaurant, roommate, and housemate matching.
4. Business Section – student and campus business listings.

Users authenticate once at the overall CampusConnect platform level. Khabar Dabar does **not** have a separate login page or a separate authentication system. A user who has already accessed CampusConnect can navigate to Khabar Dabar without logging in again.

Only two actors are included in this Khabar Dabar module:

### 2.1 Student
- Browse food items by category.
- View each item's name, description, price, availability, and collection station.
- Add food items to a cart and adjust quantities.
- Select a pickup date and time.
- Place an order.
- View order confirmation, pickup details, and order status.

### 2.2 Admin
- Manage food listings and station assignments.
- Add, edit, and remove food items.
- Change food availability between Available and Out of Stock.
- View incoming orders.
- Update order preparation and collection status.
- Verify pickup tokens and mark orders as Completed.

Station-specific management is handled through the Admin actor. There is no separate Station Staff or Canteen Manager actor in this scope.

### 2.3 Khabar Dabar stations
The implementation follows the five collection stations defined in Module 1 (section 3.1.1):
- Pillar 3
- Pillar 4
- Pillar 7
- Pillar 9
- Pillar 12

> **Open decision:** an earlier draft of this section listed only Pillar 6 and Pillar 10, and the Figma mockup shows "Pillar 14". The final list is a single array in `config/constants.js`; update it once the group confirms the stations (see section 14).

Every food listing and order identifies the relevant station so students know where to collect their food.

------------------------------------------------------------------------

# 3. Detailed Functional Module Specifications

The Khabar Dabar work is organized below into three modules. The
descriptions represent the **selected implementation scope**. Features
intentionally removed from the agreed scope are not included as
deliverables.

## Module 1 -- Station & Menu Management

### Purpose

To let the Admin manage food
listings, associate food with the correct campus station, and keep
availability information up to date. Students use this information to
browse the menu and decide what they can order.

### 3.1.1 Station mapping

-   The system supports five collection stations: Pillar 3, Pillar 4,
    Pillar 7, Pillar 9, and Pillar 12.
-   Each food item is assigned to one or more stations, or to all pillars.
-   The assigned station is displayed to students while browsing food
    and reviewing an order.
-   The Admin should be able to identify which food listings belong to the
    station they manage.

### 3.1.2 Food menu creation

The Admin can add a food item to the menu by entering: - Food
name. - Short description. - Price. - Food category. - Assigned
station(s)/pillar(s), or all pillars. - Availability status.

The current API prototype uses these categories: - Breakfast - Lunch -
Kebab/Snack

### 3.1.3 Food menu editing

The Admin can update an existing food item's information,
including its name, description, price, category, and station
assignment.

### 3.1.4 Food menu removal

The Admin can remove a food item that is no longer offered. The
interface should make the selected item clear before a deletion is
confirmed.

### 3.1.5 Food availability management

The Admin can set each food item to one of two states: - **Available:**
Students can select the item and add it to an order. - **Out of Stock:**
Students can see that the item cannot currently be ordered.

The student-facing menu should visually distinguish unavailable items
and prevent them from being added to the cart.

### 3.1.6 Student-facing menu and availability board

The customer menu displays: - Food name and image, where available. -
Price. - Category. - Short description. - Availability. - Collection
station.

Available items should be easy to find. Students should be able to
browse by the three implemented categories and see the station
associated with each item.

### 3.1.7 Module 1 expected outcome

The Admin can maintain the menu and availability information, while students
can browse an up-to-date list of food items and identify the correct
collection station.

------------------------------------------------------------------------

## Module 2 -- Food Pre-ordering and Order Management

### Purpose

To let students select food, prepare an order, choose a collection date
and time, and submit the order. The Admin can view submitted orders and
update their progress.

### 3.2.1 Browse and select food

-   Students browse the available food menu.
-   They can navigate between Breakfast, Lunch, and Kebab/Snack.
-   Each item displays its price and collection station.
-   Unavailable food cannot be added to an order.

### 3.2.2 Add items to cart

-   Students can add one or more food items to the cart.
-   Each cart item has a quantity.
-   Students can increase or decrease the quantity.
-   Students can remove an item from the cart.
-   The cart displays the selected items and their prices.

### 3.2.3 Order summary and total calculation

Before submitting an order, the system displays: - Selected food
items. - Quantity of each item. - Unit price. - Item subtotal. - Overall
order total.

The total is calculated from the current food prices and selected
quantities.

### 3.2.4 Pickup scheduling

Students select: - Pickup date. - Pickup time.

The chosen pickup details are included in the order and shown in the
order summary and confirmation.

### 3.2.5 Order submission and validation

When a student submits an order, the backend: 1. Receives the student
name, selected food IDs, quantities, pickup date, and pickup time. 2.
Checks that the requested food items exist. 3. Checks that the selected
items are marked Available. 4. Checks that the requested quantities are
valid. 5. Calculates the total amount. 6. Creates the order if
validation succeeds. 7. Returns an error if a requested item is
unavailable or the submitted information is invalid.

The current prototype initializes a successfully created order with the
status `Confirmed`. The order also records the single pickup station chosen by the student, which must be a station where every ordered item is offered.

### 3.2.6 Student order details

Students should be able to view: - Order ID. - Ordered food items and
quantities. - Total amount. - Pickup date and time. - Assigned
collection station. - Current order status.

### 3.2.7 Admin incoming-order view

The Admin can view submitted orders so they can prepare the
correct food for the selected pickup time. The order view should make
the items, quantities, pickup time, and relevant station easy to
identify.

### 3.2.8 Order status updates

The Admin can update an order through the following statuses: -
**Confirmed:** The order has been received. - **Preparing:** Staff are
preparing the food. - **Ready:** The food is ready for collection. -
**Completed:** The student has collected the order.

Students can view the latest status.

### 3.2.9 Module 2 expected outcome

Students can submit pre-orders with pickup details, and the Admin can
retrieve orders and communicate preparation progress through status
updates.

------------------------------------------------------------------------

## Module 3 -- Payment, Order Confirmation, and Pickup Verification

### Purpose

To complete the ordering journey by recording the payment/confirmation
result, identifying a confirmed order with a pickup token, and allowing
staff to verify collection.

### 3.3.1 Payment step

The intended project requirements identify SSLCommerz / bKash sandbox as
payment integration options. For the selected prototype scope: - The
checkout flow should provide a payment step. - If a real sandbox
integration is not completed, a clearly labelled simulated payment
result may be used for demonstration. - A simulated payment must not be
represented as a real payment gateway transaction. - The application
should not store raw card or wallet credentials.

### 3.3.2 Order confirmation

After the payment step is successful, the system confirms the order and
displays: - Order ID. - Ordered items and quantities. - Total amount. -
Pickup date and time. - Assigned station. - Confirmation result.

The student should receive clear feedback if the order is confirmed or
if the payment/confirmation step fails.

### 3.3.3 Digital pickup token

A confirmed order should have a unique pickup token. - The token
identifies the relevant order. - It is associated with the assigned
pillar/station. - It is associated with the selected pickup time. - It
is displayed on the student's order confirmation/details screen. - It
can be represented as a readable token string; a QR code may be used if
supported by the implementation.

### 3.3.4 Admin pickup verification

-   The Admin can enter or scan the student's pickup token.
-   The system checks that the token corresponds to a valid order.
-   The order details are shown to staff so they can identify the items
    to hand over.
-   After handing over the order, staff mark it as Completed.
-   The student-facing order status reflects the completion.

### 3.3.5 Module 3 expected outcome

The student receives an order confirmation and pickup identifier, and
the Admin can verify the order and record that it has been collected.

------------------------------------------------------------------------

# 4. Selected Non-Functional Requirements

### 4.1 Data persistence

Food items and orders should ultimately be stored in MongoDB so records
remain available after the server restarts.

### 4.2 Data validation

The backend should validate required food fields, prices, quantities,
food IDs, pickup details, and allowed order statuses.

### 4.3 Access control

Menu-management and order-management operations should be restricted to
authorized staff or administrators. Student-facing operations should
expose only appropriate student information and actions.

### 4.4 Usability

Food names, prices, availability, station locations, pickup details, and
order statuses should be easy to understand.

### 4.5 Responsive design

The customer-facing web application should work on mobile phones,
tablets, laptops, and desktop screens. The layout should adapt to
available space rather than simply stretching the mobile screen.

### 4.6 Payment safety

If a real payment provider is integrated, payment should use the
provider's secure hosted flow. The application should not collect or
store raw card or wallet credentials.

------------------------------------------------------------------------

# 5. Technology Stack

-   **Language:** JavaScript
-   **Frontend:** React
-   **Backend:** Node.js and Express.js
-   **Styling:** Tailwind CSS
-   **Database:** MongoDB
-   **ODM:** Mongoose
-   **Database hosting:** MongoDB Atlas
-   **API testing:** Postman
-   **Frontend deployment specified for the project:** Vercel
-   **Backend deployment specified for the project:** Render

The backend (Express.js with Mongoose) is connected to MongoDB Atlas, and the React/Tailwind
client for the student and admin sides has been built.

------------------------------------------------------------------------

# 6. Implementation Progress

## 6.1 Project setup

- Initialized the Node.js project using `npm init`.
- Installed Express, Mongoose, dotenv, and nodemon; configured JavaScript ES modules (`"type": "module"`).
- Added development and start scripts in `package.json`; created `.env` and `.gitignore`.
- Created the backend folders `config/`, `controllers/`, `models/`, `routes/`, and `middleware/`.
- Local server runs on port **1798**; exposed through a Visual Studio Code Dev Tunnel for Postman testing.
- Created the React client (Vite + Tailwind CSS) in `client/`.

## 6.2 Database connection: completed

MongoDB Atlas is now connected through Mongoose. The earlier problems (TLS/SSL handshake error,
ES module import/export mismatch between `server.js` and `config/db.js`, and `process.env.MONGO_URI`
being undefined) were resolved:

- `dotenv/config` is the first import in `server.js`, so environment variables load before anything reads them.
- `config/db.js` uses a default export and `server.js` imports it accordingly.
- The server connects to Atlas first and only then starts listening, printing a troubleshooting checklist if the connection fails.

Persistence is implemented with Mongoose models for foods and orders. Order numbers (#1, #2, ...) come from
a counter collection. An optional demo menu seed (`SEED_DEMO=true`) runs only when the foods collection is empty.

Still to confirm and record as evidence: restart the server and check that food items and orders remain,
and capture Atlas "Browse Collections" screenshots.

## 6.3 Current backend structure

All endpoint logic has moved out of the root `server.js` into the separate folders. `server.js` now only
wires the app together.

``` text
CampusConnect - Khabar Dabar/
├── config/
│   ├── constants.js        categories, stations, order statuses (single source of truth)
│   └── db.js               MongoDB Atlas connection
├── controllers/
│   ├── food.controller.js  Module 1 logic and validation
│   └── order.controller.js Module 2 logic and validation
├── middleware/
│   └── index.js            cors, requireAdmin (placeholder), asyncHandler, notFound, errorHandler
├── models/
│   ├── food.model.js       Food schema
│   ├── order.model.js      Order schema + order-number counter
│   └── seed.js             optional demo menu
├── routes/
│   ├── food.routes.js
│   └── order.routes.js
├── server.js
├── package.json
├── .env                    PORT, MONGO_URI, SEED_DEMO, ADMIN_KEY (optional), CLIENT_ORIGIN
└── .gitignore
```

## 6.4 Module 1: Station & Menu Management (implemented)

**Backend**
- Create, read (all and one), update, delete, and availability toggle for food items.
- Each item has: name, description, price, category (exactly three: Breakfast, Lunch, Kebab/Snack), one or more stations (or all pillars), optional image link, and availability.
- Validation: required fields, name and description length, non-negative numeric price, allowed category, allowed stations, image link format, boolean availability.
- Filters on `GET /api/foods`: `category`, `station`, `available`, and search text `q`. Invalid filter values return a clear 400 error.
- `GET /api/stations` returns each station with its item counts, so the Admin can see which listings belong to a pillar. `GET /api/categories` returns the three categories.

**Admin interface (menu management)**
- Table on tablet and desktop, cards on mobile.
- Filter by station and by category.
- Add and edit food through a form, including an "All pillars" option and per-pillar selection.
- Delete requires a confirmation that shows the item, price, category, and stations.
- Availability switch with a text label (Available or Out of stock).

**Student interface (menu and availability board)**
- Three category tabs (sidebar on desktop), station filter, search, and a "Show available only" option.
- Out-of-stock items are greyed out, labelled "Out of stock", sorted below available items, and cannot be added to the cart.
- Each card shows the image (or a placeholder), name, description, price, and collection station(s).
- The menu refreshes automatically every 30 seconds.

## 6.5 Module 2: Food Pre-ordering and Order Management (implemented)

**Backend**
- `POST /api/orders` validates the student name, food IDs, availability, quantities, pickup date and time, pickup station, and payment method; calculates the total; creates the order with status `Confirmed`.
- An order is collected from one pillar. The server checks that every item is offered at the chosen pillar and rejects the order with a clear message otherwise. If the station is omitted and exactly one pillar fits all items, it is used.
- `GET /api/orders` (admin) supports `status` and `station` filters and returns orders sorted by soonest pickup.
- `PATCH /api/orders/:id/status` (admin) accepts Confirmed, Preparing, Ready, or Completed.

**Student interface**
- Cart with quantity increase/decrease and removal; the cart survives a page refresh.
- Checkout with name, pickup date and time (past times are rejected), and pickup pillar (only pillars where every cart item is available are offered).
- Order summary with item subtotals and total before submission; double submission is prevented.
- Order confirmation screen and "Your orders" list with the live status (refreshes every 15 seconds).

**Admin interface (incoming orders)**
- Orders table (cards on mobile) showing items and quantities, pickup date and time, pillar, total, and status.
- Status filters with counts, pillar filter, a one-tap next-step button (Start preparing, Mark ready, Mark collected), and a status dropdown for corrections. Refreshes every 15 seconds.

## 6.6 Module 3: Payment, Confirmation, and Pickup Verification (in progress)

| Feature | Status |
|---|---|
| Payment step in checkout (bKash, MasterCard, Visa options) | Done as a **clearly labelled demo**; no real transaction, no card or wallet credentials collected |
| Payment method recorded on the order (`paymentMethod`, `paymentSimulated: true`) | Done |
| Order confirmation screen (order ID, items, total, pickup date/time, station) | Done |
| Unique pickup token generated for a confirmed order | **Pending** |
| Token shown on the student confirmation/details screen | **Pending** |
| Admin token lookup/verification screen | **Pending** |
| Mark Completed after token verification | Partly: Completed can be set from the order list; not yet gated by token verification |
| Real SSLCommerz / bKash sandbox integration | Not planned unless time allows; simulated payment is documented as such |

## 6.7 Frontend progress

- React with Tailwind CSS, using the Figma design identity (white background, green actions, red brand accents, Poppins font, Khabar Dabar logo).
- **Two separate interfaces by role.** The student and admin sides are different builds with no link between them. The role is set in one file (`client/src/role.js`); inside CampusConnect it will come from the platform login.
- Responsive layouts for mobile (list), tablet (two-column grid), and desktop (category sidebar, three-column grid, two-column checkout/payment).
- Screens built: Menu, Cart, Checkout (pickup details), Payment, Order confirmation/details, Your orders; Admin menu management, Admin incoming orders.
- Screens not yet built: Welcome screen, Food detail / Add to Order screen, Admin pickup-token verification.

``` text
client/src/
├── App.jsx            role-based shell and hash routes
├── role.js            student | admin
├── api.js             all calls to the backend
├── cart.js            cart state (saved in localStorage)
└── components/
    ├── StudentMenu.jsx, StudentFlow.jsx    menu, cart, checkout, payment, order details, your orders
    ├── AdminMenu.jsx, AdminOrders.jsx      menu management, incoming orders
    └── shared.jsx                          menu data hook, badges, helpers
```

## 6.8 Testing progress

- Automated checks were run on the API (validation errors, filters, multi-pillar rules, order placement, admin gating) and in a real browser (student order placement, admin status change, student seeing the new status, admin adding an all-pillars item). These checks ran against the in-memory version of the data layer.
- The MongoDB version has been checked for syntax and schema validation, and the Atlas connection has been confirmed. Full CRUD testing against Atlas is still to be done.
- Postman testing through the Dev Tunnel is partially complete (out-of-stock rejection message received, status-update endpoint reached). **A successful request/response screenshot should be captured for each endpoint before submission.**

## 6.9 Integration into the shared CampusConnect codebase (new requirement)

The four CampusConnect sections must live in **one repository, one backend, one frontend, and one MongoDB database**.
Khabar Dabar becomes one **section** inside it (the word "Module" in this document always means Module 1, 2 or 3 from Assignment 01):

- Backend folder `backend/sections/khabar-dabar/`, API prefix `/api/khabar-dabar`.
- Frontend folder `client/src/sections/khabar-dabar/`, route prefix `/khabar-dabar`.
- Collections prefixed `kd_` (for example `kd_foods`, `kd_orders`); Mongoose model names prefixed `Kd`.
- The placeholder admin key is replaced by the shared CampusConnect login and role check.

The full rules and folder structure for all four members are in `instruction.md`; current progress per section and Module is tracked in `module.md`. Status: **planned, not yet moved**.

------------------------------------------------------------------------

# 7. API Reference

**Current Dev Tunnel base URL:**

`https://hg912dcc-1798.inc1.devtunnels.ms`

The tunnel URL may change if the tunnel is recreated. After the merge, every path below gains the prefix
`/api/khabar-dabar` (for example `/api/khabar-dabar/foods`).

For requests with JSON bodies, use: `Content-Type: application/json`

**Access control (placeholder):** if `ADMIN_KEY` is set in `.env`, the admin-only endpoints (marked *admin*) require the
header `x-admin-key`. If it is not set, they stay open for testing. This is replaced by the platform login after the merge.

**Error format:** `{ "message": "..." }` with status 400 (invalid input), 401 (admin only), or 404 (not found).

## 7.1 Module 1: Food and Menu APIs

| Method | Endpoint | Description | Access |
|---|---|---|---|
| POST | `/api/foods` | Create a food item | admin |
| GET | `/api/foods` | List food; filters `category`, `station`, `available`, `q` | public |
| GET | `/api/foods/:id` | Retrieve one food item | public |
| PUT | `/api/foods/:id` | Update name, description, price, category, stations, image | admin |
| DELETE | `/api/foods/:id` | Delete a food item | admin |
| PATCH | `/api/foods/:id/availability` | Set Available / Out of Stock | admin |
| GET | `/api/stations` | Stations with total and available item counts | public |
| GET | `/api/categories` | The three categories | public |

Example food creation body (`stations` can be a list, or `"ALL"` for every pillar):

``` json
{
  "name": "Chicken Sandwich",
  "description": "Grilled chicken sandwich",
  "price": 120,
  "category": "Breakfast",
  "stations": ["Pillar 3", "Pillar 4"],
  "image": "",
  "available": true
}
```

The earlier single field `"station": "Pillar 3"` is still accepted and treated as a one-item list.

Example availability update body: `{ "available": false }`

## 7.2 Module 2: Order APIs

| Method | Endpoint | Description | Access |
|---|---|---|---|
| POST | `/api/orders` | Place a food pre-order | public (student) |
| GET | `/api/orders` | List orders; filters `status`, `station`; soonest pickup first | admin |
| GET | `/api/orders/:id` | Retrieve one order | public (student) |
| PATCH | `/api/orders/:id/status` | Update order status | admin |

Example order creation body (`foodId` is the food item's `id`; `station` and `paymentMethod` are optional as described in 6.5):

``` json
{
  "studentName": "Student 1",
  "items": [{ "foodId": "<food id>", "quantity": 2 }],
  "station": "Pillar 4",
  "paymentMethod": "bKash",
  "pickupDate": "2026-12-10",
  "pickupTime": "12:30"
}
```

Example order status update body: `{ "status": "Preparing" }`

Order statuses: `Confirmed`, `Preparing`, `Ready`, `Completed`.

## 7.3 Module 3: Payment and pickup APIs

Not yet implemented: pickup-token generation and a staff token-verification endpoint (to be named when built).

------------------------------------------------------------------------

# 8. Figma Design Reference

**Figma file:** [Khabar Dabar UI --
Figma](https://www.figma.com/design/IlVXLq1T8Vfh6aHgdNKg7o/Khabar-Dabar-UI?node-id=6-90&t=Z9ocpI63GFxr21Iw-1)

The customer-side screens were initially designed for an iPhone-sized
mobile frame. The same visual identity should be adapted for tablets,
laptops, and desktop monitors.

The current design direction includes: - White backgrounds and clean
content areas. - Green as the main action/accent color. - Red accents in
the Khabar Dabar branding. - Food photography as a major part of menu
browsing. - Clear food names and prices. - Category-based menu
navigation. - Quantity controls and prominent Add to Order actions. - A
cart/order summary and payment flow.

The following responsive approach is a proposed implementation plan, not
a claim that these layouts are already included in the mobile Figma
frames.

------------------------------------------------------------------------

# 9. Responsive Design and UI/UX Principles

## 9.1 Overall principles

-   **Clarity:** Food name, price, availability, and station should be
    easy to identify.
-   **Efficiency:** Browsing, adding food to the cart, and placing an
    order should require minimal effort.
-   **Consistency:** Buttons, typography, spacing, cards, and status
    labels should use a shared design system.
-   **Trust:** Prices, totals, pickup times, and station locations
    should be visible before order submission.
-   **Accessibility:** Text and controls should be readable and usable.
-   **Responsiveness:** Layouts should adapt to screen size rather than
    simply shrinking or stretching the mobile design.

## 9.2 Device-specific layouts

### Mobile -- below 640px

-   Single-column food list.
-   Compact navigation and category controls.
-   Food image, name, price, availability, and station shown clearly.
-   Cart and checkout actions easy to reach.
-   Full-width or comfortably sized buttons.
-   No horizontal scrolling for normal page content.

### Tablet -- approximately 640px to 1023px

-   Two-column food grid where space allows.
-   Category navigation across the top or in a compact sidebar.
-   Wider cart and order summaries.
-   Controls sized for touch interaction.

### Desktop -- 1024px and above

-   Header with branding and main navigation.
-   Category sidebar where useful.
-   Three-column food grid, depending on available width.
-   Optional persistent cart/order summary panel.
-   Staff order-management views can use structured tables or wider
    cards.

## 9.3 Screen-specific responsive behavior

### Home/menu screen

-   Mobile: vertical food list and compact category navigation.
-   Tablet: two-column food grid.
-   Desktop: category sidebar, multi-column food grid, and optional cart
    summary.

### Food details / Add to Order

-   Mobile: large food image above the item details and quantity
    selector.
-   Tablet: image and details side by side.
-   Desktop: larger image on the left and item details/order controls on
    the right.

### Cart and checkout

-   Mobile: vertically stacked cart items, pickup fields, and total.
-   Tablet: cart details and order summary can sit side by side.
-   Desktop: checkout form on the left and order summary on the right.

### Your Orders

-   Mobile: simple vertical order cards.
-   Tablet: wider cards with aligned item and price details.
-   Desktop: structured table or two-column order-detail layout.

### Payment

-   Mobile: vertically stacked payment choices and order total.
-   Tablet/Desktop: payment area and order summary can appear in
    separate columns.

## 9.4 Visual consistency

Preserve the Figma design's green-and-white identity, red branding
accents, food photography, clean typography, and prominent green action
buttons across all screen sizes.

## 9.5 Accessibility and interaction

-   Use readable font sizes and sufficient contrast.
-   Use visible labels for form fields.
-   Provide keyboard focus states.
-   Use text labels as well as colors for availability and order status.
-   Make touch targets comfortably sized.
-   Show clear success, loading, and error feedback.
-   Prevent accidental repeated order submission.
-   Keep navigation and terminology consistent.

## 9.6 Responsive implementation approach

Use CSS Grid, Flexbox, fluid widths, and Tailwind responsive utilities.
Avoid fixed-width page containers that cause overflow. Test the
interface at mobile, tablet, laptop, and desktop viewport sizes,
including portrait and landscape orientations.

Example responsive food grid:

``` jsx
<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
  {/* Food cards */}
</div>
```

------------------------------------------------------------------------

# 10. Main Screens Required for the Selected Scope

## Student/customer side

1.  **Welcome screen:** Khabar Dabar branding and Get Started action.
2.  **Menu/home screen:** Categories, food listings, prices,
    availability, and station locations.
3.  **Food detail screen:** Food image, description, price, station,
    availability, quantity selector, and Add to Order.
4.  **Cart screen:** Selected items, quantities, subtotals, and total.
5.  **Checkout screen:** Pickup date/time, order summary, and payment
    step.
6.  **Order confirmation screen:** Order ID, pickup token when
    implemented, station, pickup time, and confirmation.
7.  **Your Orders screen:** Current and previous orders with status.

## Staff/admin side

1.  **Menu management:** Add, edit, and remove food items.
2.  **Station assignment:** Associate food items with a pillar/station.
3.  **Availability management:** Set Available or Out of Stock.
4.  **Incoming orders:** View submitted orders and pickup details.
5.  **Order preparation:** Update order status.
6.  **Pickup verification:** Look up or scan a pickup token and mark
    collection Completed.

------------------------------------------------------------------------

# 11. Remaining Work

## Integration (highest priority)
- Merge into the shared CampusConnect repository following `instruction.md` (section folder, route prefix, `kd_` collections, `Kd` model names).
- Replace the placeholder admin key with the shared platform login and role check.
- Replace the free-text student name with the logged-in user.

## Database and backend
- Restart the server and confirm food items and orders persist; capture Atlas screenshots.
- Test all CRUD operations against Atlas.
- Add the Module 3 token field and endpoints.

## Module 1
- Capture Postman evidence for all eight food/menu endpoints (success and error cases).
- Confirm the final station list and categories with the group.

## Module 2
- Capture Postman evidence for all four order endpoints: valid order, unavailable food, invalid food ID, invalid quantity, wrong pillar, status update.

## Module 3
- Generate a unique pickup token for each confirmed order, and display it on the confirmation and order-details screens with station and pickup time.
- Build the admin token lookup/verification screen and gate "Completed" behind it.
- Keep the payment step clearly labelled as simulated unless a real sandbox is integrated.

## Frontend and responsive design
- Build the Welcome screen and the Food detail / Add to Order screen from the Figma.
- Check keyboard navigation, contrast, touch targets, and form feedback on all screens.
- Test at mobile, tablet, laptop, and desktop sizes in portrait and landscape.
- Deploy: client on Vercel, API on Render.

------------------------------------------------------------------------

# 12. Progress Summary

| Area | Current status |
|---|---|
| Node.js project, Express server, `.env`, `.gitignore` | Completed |
| Modular backend structure (config, controllers, middleware, models, routes) | Completed |
| MongoDB Atlas connection | **Completed** |
| Persistent storage (Mongoose models for foods and orders) | Implemented; restart check and Postman evidence to capture |
| Module 1: food/menu APIs (8 endpoints) | Implemented |
| Module 1: admin menu management UI | Implemented |
| Module 1: student menu and availability board | Implemented |
| Module 2: order APIs (4 endpoints) | Implemented |
| Module 2: cart, checkout, order details, your orders | Implemented |
| Module 2: admin incoming orders and status updates | Implemented |
| Module 3: simulated payment step and confirmation screen | Implemented (labelled demo) |
| Module 3: pickup token and admin verification | **Pending** |
| Responsive student/admin interface (mobile, tablet, desktop) | Implemented for the screens built; Welcome and Food detail screens pending |
| Role separation (student vs admin interfaces) | Implemented as separate builds; platform login pending |
| Postman testing evidence | Partially completed |
| Merge into shared CampusConnect codebase | **Planned** (rules in `instruction.md`) |
| Deployment (Vercel / Render) | Pending |

# 13. Progress Statement

The Khabar Dabar backend is now a modular Express.js API connected to MongoDB Atlas through Mongoose. Module 1
(station and menu management) and Module 2 (pre-ordering and order management) are implemented end to end:
food and order APIs, a responsive student interface (menu, cart, checkout, order confirmation, your orders), and an
admin interface (menu management, incoming orders, status updates). Food items can be offered at one, several, or all
pillars, and each order is collected from one pillar where every item is available. Module 3 is partly done: a clearly
labelled simulated payment step and a confirmation screen exist, while pickup-token generation and staff token
verification remain to be built.

The next steps are to merge the module into the shared CampusConnect codebase, capture Postman evidence and database
persistence screenshots, implement the pickup token and verification, build the remaining Figma screens, and deploy.

# 14. Open Decisions for the Group

1. **Final station list:** section 2.3 (earlier draft: Pillar 6 and Pillar 10), section 3.1.1 (five pillars), and the Figma mockup (Pillar 14) disagree. The code currently uses the five pillars from 3.1.1.
2. **Categories:** the Figma shows four tabs (Breakfast, Lunch, Kebabs, Snack); the implementation uses the three agreed categories, with Kebab/Snack as one.
3. **Stock per pillar:** availability is currently one switch per item for all pillars. Decide whether a pillar can run out while others still have the item.
4. **"Closes in 30 mins" label** on the Figma menu cards has no matching field in the spec and is not implemented.
5. **Student identity:** the student currently types a name at checkout; it should come from the platform login after the merge.
