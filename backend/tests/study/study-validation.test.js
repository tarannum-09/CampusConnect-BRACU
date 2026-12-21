// These tests verify Study Section models, trust math, validation, and isolated ST_* payment settings.
import assert from "node:assert/strict";
import test from "node:test";
import { ALL_STATUSES, PAID_STATUSES } from "../../config/study/constants.js";
import { getStudyPaymentSettings, studyPaymentReturnUrl } from "../../config/study/payment-settings.js";
import { canUserAnswerTopic } from "../../controllers/study/answer.controller.js";
import { bestAnswerPoints } from "../../controllers/study/answer-actions.controller.js";
import { buildSelectHelperFilter } from "../../controllers/study/application.controller.js";
import { confirmEscrowFunding, paymentMatchesEscrow } from "../../controllers/study/payment-callback.controller.js";
import { normalizeStudyPhone } from "../../controllers/study/payment.controller.js";
import { buildAcceptQuoteFilter, validateQuoteInput } from "../../controllers/study/quote.controller.js";
import { myTopicsFilter } from "../../controllers/study/topic-library.controller.js";
import { parseNewTopic } from "../../controllers/study/topic.controller.js";
import { StAnswer } from "../../models/study/answer.model.js";
import { StApplication } from "../../models/study/application.model.js";
import { StEscrow } from "../../models/study/escrow.model.js";
import { StProfile } from "../../models/study/profile.model.js";
import { StQuote } from "../../models/study/quote.model.js";
import { StRating } from "../../models/study/rating.model.js";
import { StResource } from "../../models/study/resource.model.js";
import { StTopic } from "../../models/study/topic.model.js";
import { createRateLimiter } from "../../utils/study/rate-limit.js";
import { computeTrust, trustLabel } from "../../utils/study/trust.js";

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
  assert.equal(StQuote.modelName, "StQuote");
  assert.equal(StQuote.collection.name, "st_quotes");
  assert.equal(StEscrow.modelName, "StEscrow");
  assert.equal(StEscrow.collection.name, "st_escrows");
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

test("uses atomic selectedHelpers $size: 0 filter for single-helper selection", () => {
  const filter = buildSelectHelperFilter("topic-1");
  assert.deepEqual(filter, {
    _id: "topic-1",
    selectedHelpers: { $size: 0 },
    status: { $nin: ["Resolved", "Closed"] },
  });
});

test("rate-limits repeated Study posts per user and resets after windowMs", () => {
  let fakeNow = 1000;
  const limiter = createRateLimiter({ windowMs: 5000, max: 2, message: "Slow down", now: () => fakeNow });
  const run = (userId) => {
    let statusCode = 200;
    let payload = null;
    let calledNext = false;
    const res = {
      status(code) { statusCode = code; return this; },
      json(body) { payload = body; return this; },
    };
    limiter({ user: { id: userId }, ip: "127.0.0.1" }, res, () => { calledNext = true; });
    return { statusCode, payload, calledNext };
  };

  assert.equal(run("u1").calledNext, true);
  assert.equal(run("u1").calledNext, true);
  const blocked = run("u1");
  assert.equal(blocked.calledNext, false);
  assert.equal(blocked.statusCode, 429);
  assert.equal(blocked.payload.message, "Slow down");
  assert.equal(run("u2").calledNext, true);

  fakeNow += 5001;
  assert.equal(run("u1").calledNext, true);
});

test("awards fixed best-answer reputation for accepted best answers without requiring upvotes", () => {
  assert.equal(bestAnswerPoints(), 15);
});

test("supports PAID_STATUSES workflow and validates quotes with atomic accept filter", () => {
  assert.deepEqual(PAID_STATUSES, ["Open", "Assigned", "Funded", "Delivered", "Completed", "Disputed", "Refunded"]);
  assert.equal(ALL_STATUSES.includes("In progress"), true);
  assert.equal(ALL_STATUSES.includes("Assigned"), true);

  assert.match(validateQuoteInput({ price: 0, message: "Hi" }).error, /greater than 0/);
  assert.match(validateQuoteInput({ price: 400, message: "   " }).error, /message is required/);
  assert.deepEqual(validateQuoteInput({ price: 450.5, message: " Can solve by tonight " }).data, {
    price: 450.5,
    message: "Can solve by tonight",
  });

  assert.deepEqual(buildAcceptQuoteFilter("t-99"), {
    _id: "t-99",
    requestType: "Paid",
    status: "Open",
    acceptedQuote: null,
    selectedHelpers: { $size: 0 },
  });

  const paidAssigned = { author: "u1", requestType: "Paid", status: "Assigned", selectedHelpers: ["u2"] };
  assert.equal(canUserAnswerTopic(paidAssigned, "u2").ok, true);
  assert.equal(canUserAnswerTopic(paidAssigned, "u3").ok, false);
  assert.equal(canUserAnswerTopic({ author: "u1", requestType: "Paid", status: "Completed", selectedHelpers: ["u2"] }, "u2").ok, false);
});

test("validates Study SSLCOMMERZ escrow payments and prevents double funding", async () => {
  assert.equal(normalizeStudyPhone("017-123 45678"), "01712345678");
  assert.equal(normalizeStudyPhone("bad-phone"), "");

  const escrow = { _id: "e1", topic: "t1", seeker: "u1", helper: "u2", amount: 500, tranId: "ST123", paymentStatus: "pending", valId: null };
  const valid = { status: "VALID", tran_id: "ST123", val_id: "VAL99", amount: "500.00", currency: "BDT", currency_type: "BDT" };
  assert.equal(paymentMatchesEscrow(escrow, "VAL99", valid), true);
  assert.equal(paymentMatchesEscrow(escrow, "VAL99", { ...valid, amount: "499.00" }), false);
  assert.equal(paymentMatchesEscrow(escrow, "VAL99", { ...valid, currency: "USD" }), false);

  let escrowState = { ...escrow };
  let topicState = { _id: "t1", status: "Assigned" };
  let walletState = null;
  const ledger = [];
  let topicUpdates = 0;
  const EscrowModel = {
    async findOneAndUpdate(filter, update) {
      if (filter._id !== escrowState._id || filter.paymentStatus !== escrowState.paymentStatus) return null;
      escrowState = { ...escrowState, ...update.$set };
      return escrowState;
    },
    async findById() { return escrowState; },
  };
  const TopicModel = {
    async findOneAndUpdate(filter, update) {
      if (filter._id !== topicState._id || filter.status !== topicState.status) return null;
      topicUpdates += 1;
      topicState = { ...topicState, ...update.$set };
      return topicState;
    },
    async findById() { return topicState; },
  };
  const WalletModel = {
    async findOneAndUpdate(filter, update) {
      if (!walletState && update.$setOnInsert) walletState = { ...update.$setOnInsert };
      if (update.$inc) walletState = { ...walletState, escrowBalance: (walletState.escrowBalance || 0) + update.$inc.escrowBalance };
      return walletState;
    },
  };
  const TransactionModel = {
    async create(docs) { ledger.push(...docs); return docs; },
  };
  const startSession = async () => ({ async withTransaction(fn) { return fn({}); }, async endSession() {} });
  const deps = { EscrowModel, TopicModel, WalletModel, TransactionModel, startSession };

  assert.equal(await confirmEscrowFunding(escrowState, "VAL99", deps), true);
  assert.equal(await confirmEscrowFunding(escrowState, "VAL99", deps), true);
  assert.equal(await confirmEscrowFunding(escrowState, "OTHER", deps), false);
  assert.equal(topicUpdates, 1);
  assert.equal(topicState.status, "Funded");
  assert.equal(walletState.escrowBalance, 500);
  assert.equal(ledger.length, 1);
  assert.equal(ledger[0].type, "hold");
  assert.equal(ledger[0].direction, "credit");
  assert.equal(ledger[0].amount, 500);
});
