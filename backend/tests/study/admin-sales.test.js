// These tests verify Study Section admin sales summary and section-scoped access control.
import assert from "node:assert/strict";
import test from "node:test";
import { canMarkBestAnswer } from "../../controllers/study/answer-actions.controller.js";
import { canUserAnswerTopic, getAnswerVisibility } from "../../controllers/study/answer.controller.js";
import { getAdminSales, getCommission, isStudyOrCampusAdmin, summarizeStudyEscrows, updateCommission } from "../../controllers/study/wallet.controller.js";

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

  for (const fn of [getCommission, updateCommission]) {
    let code = 0;
    const mockRes = { status(c) { code = c; return this; }, json() { return this; } };
    await fn({ user: { role: "admin", section: "khabar-dabar" }, body: { commissionPercent: 5 } }, mockRes);
    assert.equal(code, 403);
  }
});

test("reconciles partial_split disputes accurately in sales summary", () => {
  const summary = summarizeStudyEscrows([
    // 60/40 majority-refund split on 500 Tk (10% commission on 200 Tk helper gross = 20, payout = 180, refund = 300)
    { paymentStatus: "refunded", amount: 500, commissionAmount: 20, helperAmount: 180 },
    // 40/60 majority-release split on 500 Tk (10% commission on 300 Tk helper gross = 30, payout = 270, refund = 200)
    { paymentStatus: "released", amount: 500, commissionAmount: 30, helperAmount: 270 },
  ]);

  assert.deepEqual(summary, {
    heldCount: 0,
    heldAmount: 0,
    completedCount: 2,
    completedAmount: 500,
    commissionAmount: 50,
    helperAmount: 450,
    refundedCount: 2,
    refundedAmount: 500,
  });
});

test("blocks markBestAnswer on Paid escrow lifecycle states", () => {
  assert.equal(canMarkBestAnswer({ requestType: "Unpaid", status: "Open" }).ok, true);
  assert.equal(canMarkBestAnswer({ requestType: "Unpaid", status: "In progress" }).ok, true);
  assert.equal(canMarkBestAnswer({ requestType: "Unpaid", status: "Resolved" }).ok, false);
  for (const status of ["Assigned", "Funded", "Delivered", "Disputed", "Completed", "Refunded"]) {
    assert.equal(canMarkBestAnswer({ requestType: "Paid", status }).status, 409);
  }
});

test("lets accepted helper answer Paid topic but hides answer from seeker until funded and delivered", () => {
  const seeker = { id: "seeker1", role: "user" };
  const helper = { id: "helper1", role: "user" };
  const admin = { id: "admin1", role: "campus_admin" };
  const other = { id: "other1", role: "user" };
  const baseTopic = { requestType: "Paid", author: "seeker1", selectedHelpers: ["helper1"] };

  // Accepted helper can post while Assigned (before funding) and always view their own answer.
  assert.equal(canUserAnswerTopic({ ...baseTopic, status: "Assigned" }, "helper1").ok, true);
  assert.equal(getAnswerVisibility({ ...baseTopic, status: "Assigned" }, helper).visible, true);
  assert.equal(getAnswerVisibility({ ...baseTopic, status: "Assigned" }, admin).visible, true);

  // Seeker and other users cannot see Paid answers while Assigned or Funded (before Delivered).
  assert.equal(getAnswerVisibility({ ...baseTopic, status: "Assigned" }, seeker).visible, false);
  assert.match(getAnswerVisibility({ ...baseTopic, status: "Assigned" }, seeker).reason, /funded/i);
  assert.equal(getAnswerVisibility({ ...baseTopic, status: "Funded" }, seeker).visible, false);
  assert.match(getAnswerVisibility({ ...baseTopic, status: "Funded" }, seeker).reason, /Delivered/);
  assert.equal(getAnswerVisibility({ ...baseTopic, status: "Funded" }, other).visible, false);

  // Once Delivered (and after), seeker can see the answer to confirm delivery or raise a dispute.
  for (const status of ["Delivered", "Completed", "Disputed", "Refunded"]) {
    assert.equal(getAnswerVisibility({ ...baseTopic, status }, seeker).visible, true);
  }

  // Unpaid topics remain visible immediately.
  assert.equal(getAnswerVisibility({ requestType: "Unpaid", status: "In progress", author: "seeker1", selectedHelpers: ["helper1"] }, seeker).visible, true);
});
