// These tests verify the corner-case bug fixes for topic privacy, update validation, and Completed-topic ratings.
import assert from "node:assert/strict";
import test from "node:test";
import { resolveRatingHelperId } from "../../controllers/study/rating.controller.js";
import { canViewPrivateTopicMeta, validateTopicUpdate } from "../../utils/study/topic-validate.js";

test("BUG-1: restricts private escrow and dispute fields to author, accepted helper, and Study/Campus admins", () => {
  const topic = { author: "u-seeker", selectedHelpers: ["u-helper"] };
  assert.equal(canViewPrivateTopicMeta(topic, { id: "u-seeker", role: "user" }), true);
  assert.equal(canViewPrivateTopicMeta(topic, { id: "u-helper", role: "user" }), true);
  assert.equal(canViewPrivateTopicMeta(topic, { id: "u-st-admin", role: "admin", section: "study" }), true);
  assert.equal(canViewPrivateTopicMeta(topic, { id: "u-kd-admin", role: "admin", section: "khabar-dabar" }), false);
  assert.equal(canViewPrivateTopicMeta(topic, { id: "u-admin", role: "admin" }), false);
  assert.equal(canViewPrivateTopicMeta(topic, { id: "u-cc", role: "campus_admin" }), true);
  assert.equal(canViewPrivateTopicMeta(topic, { id: "u-other", role: "user" }), false);
  assert.equal(canViewPrivateTopicMeta(topic, null), false);
});

test("BUG-3: validates partial topic updates on PUT /api/study/topics/:id", () => {
  const paid = { requestType: "Paid" };
  const unpaid = { requestType: "Unpaid" };
  assert.match(validateTopicUpdate(paid, { title: "   " }).error, /Title/);
  assert.match(validateTopicUpdate(paid, { description: "" }).error, /Description/);
  assert.match(validateTopicUpdate(paid, { course: "   " }).error, /Course/);
  assert.match(validateTopicUpdate(paid, { category: "Nope" }).error, /Category/);
  assert.match(validateTopicUpdate(paid, { urgency: "Later" }).error, /Urgency/);
  assert.match(validateTopicUpdate(paid, { minTrust: 150 }).error, /Minimum trust/);
  assert.match(validateTopicUpdate(paid, { budget: 0 }).error, /budget/);
  assert.match(validateTopicUpdate(paid, { attachments: [{ url: "javascript:alert(1)" }] }).error, /http/);

  assert.deepEqual(validateTopicUpdate(paid, { title: "  Clean  ", course: "cse471", minTrust: 40, budget: 350 }).data, {
    title: "Clean",
    course: "CSE471",
    minTrust: 40,
    budget: 350,
  });
  assert.equal(validateTopicUpdate(unpaid, { minTrust: 50 }).data.minTrust, 0);
});

test("BUG-4: resolves helper ID for both Resolved topics (bestAnswer) and Completed Paid topics (selectedHelpers)", () => {
  assert.equal(resolveRatingHelperId({ status: "Resolved", selectedHelpers: [] }, { author: "h1" }), "h1");
  assert.equal(resolveRatingHelperId({ status: "Completed", selectedHelpers: ["h2"] }, null), "h2");
  assert.equal(resolveRatingHelperId({ status: "Open", selectedHelpers: ["h2"] }, null), "");
});
