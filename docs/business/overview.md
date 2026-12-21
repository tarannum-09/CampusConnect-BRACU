# Business Section (`bz`): Project Overview

**Owner:** Shah Ma Saiyara Srija (22299306) · CSE471 Group 6 · CampusConnect

Student and campus businesses inside CampusConnect. A verified user opens a business, the admin approves it, the owner lists products or services, and every user can search, ask questions, order (cash) and review.

## Folder map

```text
backend/  (Business Section files live inside <layer>/business/)
  routes/business/index.js               requireLogin for everything, then the 4 route files
  config/business/constants.js           categories, order statuses + allowed next steps, limits
  routes/business/business.routes.js     businesses, products of a business, reviews, admin approval
  routes/business/product.routes.js      product search, edit, availability, delete
  routes/business/inquiry.routes.js      inquiries and replies
  routes/business/order.routes.js        orders, status, analytics
  controllers/business/helpers.js        getUserId, isValidId, cleanText, onlyAdmins, sendEmailSafely
  controllers/business/business.controller.js       M1 profile + M2 business search
  controllers/business/admin.controller.js          M1 approve / reject
  controllers/business/product-input.js             M1 product form checks
  controllers/business/product.controller.js        M1 product CRUD + M2 product search
  controllers/business/inquiry.controller.js        M2 inquiries
  controllers/business/review.controller.js         M2 reviews + average rating
  controllers/business/order.controller.js          M3 place order, list orders
  controllers/business/order-status.controller.js   M3 status + stock
  controllers/business/analytics.controller.js      M3 chart data
  models/business/  business, product, inquiry, order, review
  seeds/business/   seed, seed-activity, seed-data
  scripts/business/ seed-demo.js

client/src/sections/business/
  index.jsx        tabs + cart state
  api.js           every call to /api/business/...
  constants.js     order steps, owner buttons, badge colours, Tailwind class names
  utils.js         money, dateText, dayString, readImageFile
  components/      one screen or piece per file (see module.md "Where to change")
```

## Main flows (screen -> API -> controller -> model)

1. **Open a business (M1):** My Business → `BusinessForm` → `POST /businesses` → `createBusiness` (checks the user is active and email-verified) → `BzBusiness` with status `pending`.
2. **Approve (M1):** Approvals tab (or the shared CampusConnect admin page) → `PATCH /admin/:id/approve` → `approveBusiness` → status `approved` + email to owner.
3. **List items (M1):** My Business → Manage products → `ProductForm` → `POST /businesses/:id/products` → `addProduct` + `readProductInput` → `BzProduct`. Stock 0 always means Unavailable.
4. **Search (M2):** Browse → `FilterBar` → `GET /products?keyword&category&minPrice&maxPrice&minRating` → `searchProducts` (only approved businesses, rating from the business).
5. **Ask (M2):** business page → Ask a question → `POST /inquiries` → `createInquiry` → `BzInquiry` + email to owner. Both sides reply in `InquiryThread` → `POST /inquiries/:id/replies`.
6. **Order (M3):** Add to cart (one business per cart) → Cart → `POST /orders` → `placeOrder` re-reads prices and stock from the database → `BzOrder` status `pending` + email to owner.
7. **Process (M3):** Business Orders → Accept / Mark Ready / Complete / Cancel → `PATCH /orders/:id/status` → `updateOrderStatus`. Accept runs `takeStock` (stock never goes below 0, all-or-nothing); Cancel after Accept runs `giveBackStock`. Buyer gets an email each time; My Orders refreshes every 15 s.
8. **Review (M2):** My Orders → Rate this order (only Completed, once) → `POST /reviews` → `createReview` → `refreshAverageRating` updates the business.
9. **Analytics (M3):** Analytics → `GET /analytics?businessId&from&to&groupBy` → `getAnalytics` groups the orders and reviews in JavaScript by day or month (Bangladesh time) → four Chart.js charts.

## Rules worth saying in the viva

- The owner of a business can never order from it or send it an inquiry.
- The server never trusts the cart: prices and stock are read again when the order is placed.
- Two owners clicking "Accept" at the same time cannot take stock twice: the status change is locked with `updateOne({ _id, status: oldStatus })`.
- Editing an approved business sends it back to `pending`.
- Emails are sent in the background with `sendEmailSafely`; a Gmail failure never breaks the order.

## How to test quickly

1. Log in as a student, open **Business Section → My Business**, create a business.
2. Log in as the CampusConnect admin, approve it (Approvals tab or `/campus-admin`).
3. As the owner, add 2-3 items (one with stock 0 to see Unavailable).
4. As a second student: Browse → filter → open the business → Ask a question → Add to cart → place order.
5. As the owner: reply to the inquiry; Accept → Mark Ready → Complete. Check stock dropped.
6. As the buyer: My Orders → Rate this order. Check the average rating on the business.
7. As the owner: Analytics → change the dates and Group by.
8. Import `postman/business.postman_collection.json` for the API tests (set `baseUrl` and `token`).
