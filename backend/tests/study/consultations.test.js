// These tests verify FN 4.1 consultation models, validation, accept/decline rules, and chat access.
import assert from "node:assert/strict";
import test from "node:test";
import {
  checkChatAccess,
  validateConsultationDecision,
  validateConsultationInput,
  validateMessageBody,
} from "../../controllers/study/consultation.controller.js";
import { StConsultation } from "../../models/study/consultation.model.js";
import { StMessage } from "../../models/study/message.model.js";
import { createRateLimiter } from "../../utils/study/rate-limit.js";

test("uses StConsultation and StMessage model/collection prefixes", () => {
  assert.equal(StConsultation.modelName, "StConsultation");
  assert.equal(StConsultation.collection.name, "st_consultations");
  assert.equal(StMessage.modelName, "StMessage");
  assert.equal(StMessage.collection.name, "st_messages");
});

test("validates consultation requests and helper decisions", () => {
  const seekerId = "507f1f77bcf86cd799439011";
  const helperId = "507f1f77bcf86cd799439012";
  const topicId = "507f1f77bcf86cd799439013";

  assert.match(validateConsultationInput({ helperId: "bad", message: "Hi" }, seekerId).error, /valid helperId/);
  assert.match(validateConsultationInput({ helperId: seekerId, message: "Hi" }, seekerId).error, /yourself/);
  assert.match(validateConsultationInput({ helperId, topicId: "bad", message: "Hi" }, seekerId).error, /Invalid topicId/);
  assert.match(validateConsultationInput({ helperId, message: "   " }, seekerId).error, /required/);
  assert.deepEqual(validateConsultationInput({ helperId, topicId, message: " Need help on DP " }, seekerId).data, {
    helperId,
    topicId,
    message: "Need help on DP",
  });

  assert.deepEqual(validateConsultationDecision("accept"), { status: "Accepted" });
  assert.deepEqual(validateConsultationDecision("decline"), { status: "Declined" });
  assert.match(validateConsultationDecision("maybe").error, /accept.*decline/);
});

test("gates 1-to-1 chat access to seeker/helper on Accepted consultations only", () => {
  const base = { seeker: "u1", helper: "u2", status: "Accepted" };
  assert.equal(checkChatAccess(null, "u1").status, 404);
  assert.equal(checkChatAccess(base, "u3").status, 403);
  assert.equal(checkChatAccess({ ...base, status: "Pending" }, "u1").status, 409);
  assert.equal(checkChatAccess({ ...base, status: "Declined" }, "u2").status, 409);
  assert.deepEqual(checkChatAccess(base, "u1"), { ok: true });
  assert.deepEqual(checkChatAccess({ seeker: { _id: "u1" }, helper: { _id: "u2" }, status: "Accepted" }, "u2"), { ok: true });
});

test("validates message bodies and rate-limits rapid messages", () => {
  assert.match(validateMessageBody({ body: "   " }).error, /cannot be empty/);
  assert.match(validateMessageBody({ body: "a".repeat(2001) }).error, /2000 characters/);
  assert.deepEqual(validateMessageBody({ body: "  Hello!  " }), { text: "Hello!" });

  const limiter = createRateLimiter({ windowMs: 60000, max: 2, message: "Slow down" });
  const call = (userId) => {
    let statusCode = 200;
    let passed = false;
    limiter({ user: { id: userId }, ip: "127.0.0.1" }, { status(c) { statusCode = c; return this; }, json() { return this; } }, () => { passed = true; });
    return { statusCode, passed };
  };
  assert.equal(call("u1").passed, true);
  assert.equal(call("u1").passed, true);
  assert.equal(call("u1").statusCode, 429);
  assert.equal(call("u2").passed, true);
});
