import assert from "node:assert/strict";
import test from "node:test";
import jwt from "jsonwebtoken";
import { requireKhabarDabarAdmin } from "../../../middleware/index.js";

const secret = "test-jwt-secret";

function runMiddleware(user) {
  const token = jwt.sign(user, secret);
  const req = {
    get: () => `Bearer ${token}`,
  };
  const res = {
    statusCode: 200,
    body: undefined,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
  let nextCalled = false;

  process.env.JWT_SECRET = secret;
  requireKhabarDabarAdmin(req, res, () => {
    nextCalled = true;
  });

  return { res, nextCalled };
}

test("allows Khabar Dabar section admins and campus admins", () => {
  assert.equal(runMiddleware({ role: "admin", section: "khabar-dabar" }).nextCalled, true);
  assert.equal(runMiddleware({ role: "campus_admin" }).nextCalled, true);
});

test("rejects admins for other sections and non-admin users", () => {
  for (const user of [
    { role: "admin", section: "study" },
    { role: "student", section: "khabar-dabar" },
  ]) {
    const { res, nextCalled } = runMiddleware(user);
    assert.equal(nextCalled, false);
    assert.equal(res.statusCode, 403);
    assert.deepEqual(res.body, { message: "Wrong role" });
  }
});
