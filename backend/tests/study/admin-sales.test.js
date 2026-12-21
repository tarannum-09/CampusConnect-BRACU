// These tests verify Study Section admin sales summary and section-scoped access control.
import assert from "node:assert/strict";
import test from "node:test";
import { getAdminSales, isStudyOrCampusAdmin, summarizeStudyEscrows } from "../../controllers/study/wallet.controller.js";

test("summarizes Study escrows into held, completed, commission, payout, and refunded totals", () => {
  const summary = summarizeStudyEscrows([
    { paymentStatus: "funded", amount: 500 },
    { paymentStatus: "funded", amount: 300.5 },
    { paymentStatus: "released", amount: 1000, commissionAmount: 100, helperAmount: 900 },
    { paymentStatus: "released", amount: 400, commissionAmount: 40, helperAmount: 360 },
    { paymentStatus: "refunded", amount: 250 },
    { paymentStatus: "pending", amount: 999 },
    { paymentStatus: "failed", amount: 777 },
    { paymentStatus: "cancelled", amount: 111 },
  ]);

  assert.deepEqual(summary, {
    heldCount: 2,
    heldAmount: 800.5,
    completedCount: 2,
    completedAmount: 1400,
    commissionAmount: 140,
    helperAmount: 1260,
    refundedCount: 1,
    refundedAmount: 250,
  });
});

test("restricts Study admin sales to campus_admin and study section admin", async () => {
  assert.equal(isStudyOrCampusAdmin({ role: "campus_admin" }), true);
  assert.equal(isStudyOrCampusAdmin({ role: "admin", section: "study" }), true);
  assert.equal(isStudyOrCampusAdmin({ role: "admin", section: "business" }), false);
  assert.equal(isStudyOrCampusAdmin({ role: "admin" }), false);
  assert.equal(isStudyOrCampusAdmin({ role: "user" }), false);

  let statusCode = 0;
  let body = null;
  const res = {
    status(code) { statusCode = code; return this; },
    json(payload) { body = payload; return this; },
  };
  await getAdminSales({ user: { role: "user" }, query: {} }, res);
  assert.equal(statusCode, 403);
  assert.match(body.message, /Only admins/);
});
