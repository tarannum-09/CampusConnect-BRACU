// These tests verify Study Section models, trust math, validation, and isolated ST_* payment settings.
import assert from "node:assert/strict";
import test from "node:test";
import { getStudyPaymentSettings, studyPaymentReturnUrl } from "../config/payment-settings.js";
import { canUserAnswerTopic } from "../controllers/answer.controller.js";
import { myTopicsFilter } from "../controllers/topic-library.controller.js";
import { parseNewTopic } from "../controllers/topic.controller.js";
import { StAnswer } from "../models/answer.model.js";
import { StApplication } from "../models/application.model.js";
import { StProfile } from "../models/profile.model.js";
import { StRating } from "../models/rating.model.js";
import { StResource } from "../models/resource.model.js";
import { StTopic } from "../models/topic.model.js";
import { computeTrust, trustLabel } from "../utils/trust.js";

test("uses St* model names and st_* collection names", () => {
  assert.equal(StTopic.modelName, "StTopic");
  assert.equal(StTopic.collection.name, "st_topics");
  assert.equal(StAnswer.modelName, "StAnswer");
  assert.equal(StAnswer.collection.name, "st_answers");
  assert.equal(StApplication.modelName, "StApplication");
  assert.equal(StApplication.collection.name, "st_applications");
  assert.equal(StRating.modelName, "StRating");
  assert.equal(StRating.collection.name, "st_ratings");
  assert.equal(StProfile.modelName, "StProfile");
  assert.equal(StProfile.collection.name, "st_profiles");
  assert.equal(StResource.modelName, "StResource");
  assert.equal(StResource.collection.name, "st_resources");
});

test("computes trust scores and labels within 0-100", () => {
  assert.equal(trustLabel(0), "New");
  assert.equal(trustLabel(25), "Building");
  assert.equal(trustLabel(50), "Trusted");
  assert.equal(trustLabel(80), "Highly Trusted");

  const empty = computeTrust(null);
  assert.equal(empty.score, 0);
  assert.equal(empty.label, "New");

  const trusted = computeTrust({
    stats: { acceptedAnswers: 10, completedRequests: 10, lostDisputes: 0, ratingTotal: 45, ratingCount: 10 },
  });
  assert.equal(trusted.label, "Trusted");
  assert.equal(trusted.avgRating, 4.5);
});

test("validates new topics and paid budget constraints", () => {
  assert.match(parseNewTopic({ title: "Help" }).error, /required/);
  assert.match(parseNewTopic({ title: "DP help", description: "Need help", course: "CSE221", requestType: "Paid", budget: 0 }).error, /budget greater than 0/);

  const valid = parseNewTopic({
    title: "Bellman-Ford negative cycle",
    description: "Why V-1 iterations?",
    course: "cse221",
    requestType: "Paid",
    budget: 500,
    minTrust: 50,
    tags: "graphs, bellman-ford",
  });
  assert.equal(valid.error, undefined);
  assert.equal(valid.data.course, "CSE221");
  assert.equal(valid.data.budget, 500);
  assert.equal(valid.data.minTrust, 50);
});

test("uses dedicated ST_SSLCOMMERZ_* and ST_PUBLIC_API_URL settings", () => {
  const prev = {
    store: process.env.ST_SSLCOMMERZ_STORE_ID,
    pass: process.env.ST_SSLCOMMERZ_STORE_PASSWORD,
    api: process.env.ST_PUBLIC_API_URL,
    client: process.env.CLIENT_ORIGIN,
  };

  process.env.ST_SSLCOMMERZ_STORE_ID = "study-store";
  process.env.ST_SSLCOMMERZ_STORE_PASSWORD = "study-password";
  process.env.ST_PUBLIC_API_URL = "https://api.example.com";
  process.env.CLIENT_ORIGIN = "http://localhost:5173";

  const cfg = getStudyPaymentSettings();
  assert.equal(cfg.error, undefined);
  assert.equal(cfg.callbacks.success, "https://api.example.com/api/study/payments/sslcommerz/success");
  assert.equal(studyPaymentReturnUrl(cfg.clientOrigin, "abc123", "success"), "http://localhost:5173/study#/topics/abc123?payment=success");

  process.env.ST_SSLCOMMERZ_STORE_ID = prev.store;
  process.env.ST_SSLCOMMERZ_STORE_PASSWORD = prev.pass;
  process.env.ST_PUBLIC_API_URL = prev.api;
  process.env.CLIENT_ORIGIN = prev.client;
});

test("enforces single accepted helper rules on paid and unpaid topics", () => {
  const paidOpen = { author: "u1", requestType: "Paid", status: "Open", selectedHelpers: [] };
  assert.equal(canUserAnswerTopic(paidOpen, "u2").ok, false);

  const paidAccepted = { author: "u1", requestType: "Paid", status: "In progress", selectedHelpers: ["u2"] };
  assert.equal(canUserAnswerTopic(paidAccepted, "u2").ok, true);
  assert.equal(canUserAnswerTopic(paidAccepted, "u3").ok, false);

  const unpaidOpen = { author: "u1", requestType: "Unpaid", status: "Open", selectedHelpers: [] };
  assert.equal(canUserAnswerTopic(unpaidOpen, "u2").ok, true);
  assert.equal(canUserAnswerTopic(unpaidOpen, "u3").ok, true);

  const unpaidAccepted = { author: "u1", requestType: "Unpaid", status: "In progress", selectedHelpers: ["u2"] };
  assert.equal(canUserAnswerTopic(unpaidAccepted, "u2").ok, true);
  assert.equal(canUserAnswerTopic(unpaidAccepted, "u3").ok, false);
});

test("includes both posted and accepted-to-help topics in My topics filter", () => {
  const filter = myTopicsFilter("u2", "Open,In progress");
  assert.deepEqual(filter.$or, [{ author: "u2" }, { selectedHelpers: "u2" }]);
  assert.deepEqual(filter.status, { $in: ["Open", "In progress"] });
});
