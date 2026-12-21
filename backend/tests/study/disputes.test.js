// These tests verify FN 3.5 dispute validation, atomic resolutions, ledger rows, and trust penalties.
import assert from "node:assert/strict";
import test from "node:test";
import { settleTopicDelivery } from "../../controllers/study/delivery.controller.js";
import { resolveDisputeById, validateDisputeInput, validateResolutionInput } from "../../controllers/study/dispute.controller.js";
import { StDispute } from "../../models/study/dispute.model.js";
import { computeDisputeSettlement } from "../../utils/study/dispute-ledger.js";
import { computeTrust } from "../../utils/study/trust.js";

// Creates an in-memory store with rollback simulation for dispute resolution transactions.
function createFakeDisputeStore(seed) {
  let state = structuredClone(seed);
  const startSession = async () => ({
    async withTransaction(fn) {
      const snapshot = structuredClone(state);
      try { return await fn({ id: "fake-session" }); } catch (err) { state = snapshot; throw err; }
    },
    async endSession() {},
  });
  const DisputeModel = {
    async findById(id) { return state.disputes.find((d) => d._id === id) || null; },
    async findOneAndUpdate(filter, update) {
      const row = state.disputes.find((d) => d._id === filter._id && d.status === filter.status);
      if (!row) return null;
      Object.assign(row, update.$set);
      return row;
    },
  };
  const EscrowModel = {
    async findOne(filter) { return state.escrows.find((e) => e._id === filter._id && e.paymentStatus === filter.paymentStatus) || null; },
    async findOneAndUpdate(filter, update) {
      const row = state.escrows.find((e) => e._id === filter._id && e.paymentStatus === filter.paymentStatus);
      if (!row) return null;
      Object.assign(row, update.$set);
      return row;
    },
  };
  const TopicModel = {
    async findById(id) { return state.topics.find((t) => t._id === id) || null; },
    async findOneAndUpdate(filter, update) {
      const row = state.topics.find((t) => t._id === filter._id);
      if (!row) return null;
      Object.assign(row, update.$set);
      return row;
    },
  };
  const WalletModel = {
    async findOneAndUpdate(filter, update) {
      let row = state.wallets.find((w) => w.user === filter.user);
      if (!row && update.$setOnInsert) { row = { ...update.$setOnInsert }; state.wallets.push(row); }
      if (!row) return null;
      if (filter.escrowBalance?.$gte !== undefined && row.escrowBalance < filter.escrowBalance.$gte) return null;
      if (update.$inc?.escrowBalance) row.escrowBalance += update.$inc.escrowBalance;
      if (update.$inc?.earnedBalance) row.earnedBalance += update.$inc.earnedBalance;
      return row;
    },
  };
  const ProfileModel = {
    async findOneAndUpdate(filter, update) {
      let row = state.profiles.find((p) => p.user === filter.user);
      if (!row) { row = { user: filter.user, stats: { completedRequests: 0, lostDisputes: 0 } }; state.profiles.push(row); }
      if (update.$inc["stats.lostDisputes"]) row.stats.lostDisputes = (row.stats.lostDisputes || 0) + update.$inc["stats.lostDisputes"];
      if (update.$inc["stats.completedRequests"]) row.stats.completedRequests = (row.stats.completedRequests || 0) + update.$inc["stats.completedRequests"];
      return row;
    },
  };
  const SettingsModel = { async findOne() { return state.settings; } };
  const TransactionModel = { async create(docs) { state.transactions.push(...docs); return docs; } };
  return { getState: () => state, deps: { startSession, DisputeModel, EscrowModel, TopicModel, WalletModel, ProfileModel, SettingsModel, TransactionModel } };
}

test("uses StDispute model and st_disputes collection", () => {
  assert.equal(StDispute.modelName, "StDispute");
  assert.equal(StDispute.collection.name, "st_disputes");
});

test("validates dispute inputs and resolution split rules", () => {
  assert.match(validateDisputeInput({ reason: "  " }).error, /reason is required/);
  assert.deepEqual(validateDisputeInput({ reason: "Wrong work", evidence: ["https://a", "https://b"] }).data, {
    reason: "Wrong work",
    evidence: "https://a\nhttps://b",
  });
  assert.match(validateResolutionInput({ resolution: "bad" }).error, /Resolution must be/);
  assert.match(validateResolutionInput({ resolution: "partial_split", seekerPercent: 60, helperPercent: 30 }).error, /sum to 100/);
  assert.deepEqual(validateResolutionInput({ resolution: "partial_split", seekerPercent: 60, helperPercent: 40, adminNote: "Fair" }).data, {
    resolution: "partial_split", seekerPercent: 60, helperPercent: 40, adminNote: "Fair",
  });
});

test("computes dispute settlements for full_refund, partial_split, and release", () => {
  const refund = computeDisputeSettlement(500, "full_refund", 100, 0, 10);
  assert.equal(refund.refundAmount, 500);
  assert.equal(refund.helperAmount, 0);
  assert.equal(refund.topicStatus, "Refunded");
  assert.equal(refund.loser, "helper");

  const split = computeDisputeSettlement(500, "partial_split", 60, 40, 10);
  assert.equal(split.refundAmount, 300);
  assert.equal(split.helperGross, 200);
  assert.equal(split.commissionAmount, 20);
  assert.equal(split.helperAmount, 180);
  assert.equal(split.topicStatus, "Refunded");
  assert.equal(split.loser, null);

  const release = computeDisputeSettlement(500, "release", 0, 100, 10);
  assert.equal(release.commissionAmount, 50);
  assert.equal(release.helperAmount, 450);
  assert.equal(release.topicStatus, "Completed");
  assert.equal(release.loser, "seeker");
});

test("resolves full_refund once, logs refund, penalizes helper trust, and blocks double resolve", async () => {
  const store = createFakeDisputeStore({
    disputes: [{ _id: "d1", topic: "t1", escrow: "e1", raisedBy: "seeker1", againstUser: "helper1", status: "Open" }],
    topics: [{ _id: "t1", requestType: "Paid", status: "Disputed" }],
    escrows: [{ _id: "e1", topic: "t1", seeker: "seeker1", helper: "helper1", amount: 500, paymentStatus: "funded" }],
    wallets: [{ user: "seeker1", earnedBalance: 0, escrowBalance: 500 }],
    profiles: [{ user: "helper1", stats: { acceptedAnswers: 5, completedRequests: 0, lostDisputes: 0, ratingTotal: 0, ratingCount: 0 } }],
    settings: { key: "default", commissionPercent: 10 },
    transactions: [],
  });

  await assert.rejects(() => settleTopicDelivery("t1", { autoConfirmed: true }, store.deps), /Delivered/);
  const result = await resolveDisputeById("d1", "admin1", { resolution: "full_refund", seekerPercent: 100, helperPercent: 0, adminNote: "No work delivered" }, store.deps);
  const state = store.getState();

  assert.equal(result.dispute.status, "Resolved");
  assert.equal(result.topic.status, "Refunded");
  assert.equal(result.escrow.paymentStatus, "refunded");
  assert.equal(state.wallets.find((w) => w.user === "seeker1").escrowBalance, 0);
  assert.equal(state.profiles[0].stats.lostDisputes, 1);
  assert.equal(computeTrust(state.profiles[0]).score, 8);
  assert.deepEqual(state.transactions.map((t) => `${t.user}:${t.type}:${t.direction}:${t.amount}`), ["seeker1:refund:credit:500"]);
  await assert.rejects(() => resolveDisputeById("d1", "admin1", { resolution: "full_refund" }, store.deps), /already been resolved/);
});

test("resolves partial_split and release accurately and rolls back on insufficient escrow", async () => {
  const splitStore = createFakeDisputeStore({
    disputes: [{ _id: "d2", topic: "t2", escrow: "e2", raisedBy: "seeker1", againstUser: "helper1", status: "Open" }],
    topics: [{ _id: "t2", requestType: "Paid", status: "Disputed" }],
    escrows: [{ _id: "e2", topic: "t2", seeker: "seeker1", helper: "helper1", amount: 500, paymentStatus: "funded" }],
    wallets: [{ user: "seeker1", earnedBalance: 0, escrowBalance: 500 }],
    profiles: [],
    settings: { key: "default", commissionPercent: 10 },
    transactions: [],
  });
  await resolveDisputeById("d2", "admin1", { resolution: "partial_split", seekerPercent: 60, helperPercent: 40, adminNote: "Partial" }, splitStore.deps);
  const s = splitStore.getState();
  assert.equal(s.wallets.find((w) => w.user === "seeker1").escrowBalance, 0);
  assert.equal(s.wallets.find((w) => w.user === "helper1").earnedBalance, 180);
  assert.deepEqual(s.transactions.map((t) => `${t.user}:${t.type}:${t.direction}:${t.amount}`), [
    "seeker1:refund:credit:300",
    "helper1:release:credit:180",
    "helper1:commission:debit:20",
  ]);

  const relStore = createFakeDisputeStore({
    disputes: [{ _id: "d3", topic: "t3", escrow: "e3", raisedBy: "seeker1", againstUser: "helper1", status: "Open" }],
    topics: [{ _id: "t3", requestType: "Paid", status: "Disputed" }],
    escrows: [{ _id: "e3", topic: "t3", seeker: "seeker1", helper: "helper1", amount: 400, paymentStatus: "funded" }],
    wallets: [{ user: "seeker1", earnedBalance: 0, escrowBalance: 400 }],
    profiles: [],
    settings: { key: "default", commissionPercent: 10 },
    transactions: [],
  });
  await resolveDisputeById("d3", "admin1", { resolution: "release", seekerPercent: 0, helperPercent: 100, adminNote: "Work valid" }, relStore.deps);
  const r = relStore.getState();
  assert.equal(r.topics[0].status, "Completed");
  assert.equal(r.wallets.find((w) => w.user === "helper1").earnedBalance, 360);
  assert.equal(r.profiles.find((p) => p.user === "seeker1").stats.lostDisputes, 1);
  assert.equal(r.profiles.find((p) => p.user === "helper1").stats.completedRequests, 1);

  const badStore = createFakeDisputeStore({
    disputes: [{ _id: "d4", topic: "t4", escrow: "e4", status: "Open" }],
    topics: [{ _id: "t4", requestType: "Paid", status: "Disputed" }],
    escrows: [{ _id: "e4", topic: "t4", seeker: "seeker1", helper: "helper1", amount: 400, paymentStatus: "funded" }],
    wallets: [{ user: "seeker1", earnedBalance: 0, escrowBalance: 50 }],
    profiles: [],
    settings: { key: "default", commissionPercent: 10 },
    transactions: [],
  });
  await assert.rejects(() => resolveDisputeById("d4", "admin1", { resolution: "full_refund" }, badStore.deps), /Insufficient held escrow/);
  assert.equal(badStore.getState().disputes[0].status, "Open");
});
