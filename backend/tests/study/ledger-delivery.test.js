// These tests verify FN 3.3 delivery/commission release and FN 3.4 atomic wallet ledger rules.
import assert from "node:assert/strict";
import test from "node:test";
import { autoConfirmExpiredDeliveries, isAutoConfirmDue, settleTopicDelivery } from "../../controllers/study/delivery.controller.js";
import { validateCommissionPercent } from "../../controllers/study/wallet.controller.js";
import { StSettings } from "../../models/study/settings.model.js";
import { StTransaction } from "../../models/study/transaction.model.js";
import { StWallet } from "../../models/study/wallet.model.js";
import { releaseEscrowFunds, splitEscrowAmount } from "../../utils/study/ledger.js";

// Creates an in-memory transactional store simulating MongoDB session rollback on errors.
function createFakeStore(seed) {
  let state = structuredClone(seed);
  const startSession = async () => ({
    async withTransaction(fn) {
      const snapshot = structuredClone(state);
      try { return await fn({ id: "fake-session" }); } catch (err) { state = snapshot; throw err; }
    },
    async endSession() {},
  });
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
  const TopicModel = {
    async findById(id) { return state.topics.find((t) => t._id === id) || null; },
    async find(filter) {
      return state.topics.filter((t) => t.requestType === filter.requestType && t.status === filter.status && new Date(t.deliveredAt) <= filter.deliveredAt.$lte);
    },
    async findOneAndUpdate(filter, update) {
      const row = state.topics.find((t) => t._id === filter._id && t.status === filter.status);
      if (!row) return null;
      Object.assign(row, update.$set);
      return row;
    },
  };
  const EscrowModel = {
    async findOne(filter) { return state.escrows.find((e) => e.topic === filter.topic && e.paymentStatus === filter.paymentStatus) || null; },
    async findOneAndUpdate(filter, update) {
      const row = state.escrows.find((e) => e._id === filter._id && e.paymentStatus === filter.paymentStatus);
      if (!row) return null;
      Object.assign(row, update.$set);
      return row;
    },
  };
  const ProfileModel = {
    async findOneAndUpdate(filter, update) {
      let row = state.profiles.find((p) => p.user === filter.user);
      if (!row) { row = { user: filter.user, stats: { completedRequests: 0 } }; state.profiles.push(row); }
      row.stats.completedRequests += update.$inc["stats.completedRequests"];
      return row;
    },
  };
  const SettingsModel = { async findOne() { return state.settings; } };
  const TransactionModel = { async create(docs) { state.transactions.push(...docs); return docs; } };
  return { getState: () => state, deps: { startSession, WalletModel, TopicModel, EscrowModel, ProfileModel, SettingsModel, TransactionModel } };
}

test("uses StWallet, StTransaction, and StSettings model/collection prefixes", () => {
  assert.equal(StWallet.modelName, "StWallet");
  assert.equal(StWallet.collection.name, "st_wallets");
  assert.equal(StTransaction.modelName, "StTransaction");
  assert.equal(StTransaction.collection.name, "st_transactions");
  assert.equal(StSettings.modelName, "StSettings");
  assert.equal(StSettings.collection.name, "st_settings");
});

test("splits commission accurately and validates commission percentages", () => {
  assert.deepEqual(splitEscrowAmount(500, 10), { total: 500, commissionPercent: 10, commissionAmount: 50, helperAmount: 450 });
  assert.deepEqual(splitEscrowAmount(333.33, 12.5), { total: 333.33, commissionPercent: 12.5, commissionAmount: 41.67, helperAmount: 291.66 });
  assert.match(validateCommissionPercent(-1).error, /0 and 100/);
  assert.match(validateCommissionPercent(101).error, /0 and 100/);
  assert.match(validateCommissionPercent("abc").error, /valid number/);
  assert.equal(validateCommissionPercent(7.5).value, 7.5);
});

test("settles Delivered topic atomically with commission, completedRequests, and append-only ledger", async () => {
  const store = createFakeStore({
    wallets: [{ user: "seeker1", earnedBalance: 0, escrowBalance: 500 }],
    topics: [{ _id: "t1", requestType: "Paid", status: "Delivered", deliveredAt: "2026-12-10T00:00:00Z" }],
    escrows: [{ _id: "e1", topic: "t1", seeker: "seeker1", helper: "helper1", amount: 500, paymentStatus: "funded" }],
    profiles: [{ user: "helper1", stats: { completedRequests: 2 } }],
    settings: { key: "default", commissionPercent: 10 },
    transactions: [],
  });

  const result = await settleTopicDelivery("t1", { autoConfirmed: false }, store.deps);
  const state = store.getState();

  assert.equal(result.topic.status, "Completed");
  assert.equal(result.escrow.paymentStatus, "released");
  assert.equal(state.wallets.find((w) => w.user === "seeker1").escrowBalance, 0);
  assert.equal(state.wallets.find((w) => w.user === "helper1").earnedBalance, 450);
  assert.equal(state.profiles[0].stats.completedRequests, 3);
  assert.equal(state.transactions.length, 3);
  assert.deepEqual(state.transactions.map((t) => `${t.user}:${t.type}:${t.direction}:${t.amount}`), [
    "seeker1:release:debit:500",
    "helper1:release:credit:450",
    "helper1:commission:debit:50",
  ]);
  await assert.rejects(() => settleTopicDelivery("t1", {}, store.deps), /already|Delivered/);
});

test("rolls back wallet release when held escrow balance is insufficient (never negative)", async () => {
  const store = createFakeStore({
    wallets: [{ user: "seeker1", earnedBalance: 0, escrowBalance: 100 }],
    topics: [{ _id: "t1", requestType: "Paid", status: "Delivered", deliveredAt: "2026-12-10T00:00:00Z" }],
    escrows: [{ _id: "e1", topic: "t1", seeker: "seeker1", helper: "helper1", amount: 500, paymentStatus: "funded" }],
    profiles: [],
    settings: { key: "default", commissionPercent: 10 },
    transactions: [],
  });

  await assert.rejects(() => settleTopicDelivery("t1", {}, store.deps), /Insufficient held escrow/);
  const state = store.getState();
  assert.equal(state.topics[0].status, "Delivered");
  assert.equal(state.escrows[0].paymentStatus, "funded");
  assert.equal(state.wallets[0].escrowBalance, 100);
  assert.equal(state.transactions.length, 0);
  await assert.rejects(() => releaseEscrowFunds({ seekerId: "seeker1", helperId: "helper1", topicId: "t1", escrowId: "e1", amount: 200, commissionPercent: 10 }, null, store.deps), /Insufficient/);
});

test("auto-confirms only Delivered topics past the 72h timeout", async () => {
  const now = Date.parse("2026-12-19T00:00:00Z");
  assert.equal(isAutoConfirmDue({ status: "Delivered", deliveredAt: "2026-12-15T23:59:59Z" }, 72, now), true);
  assert.equal(isAutoConfirmDue({ status: "Delivered", deliveredAt: "2026-12-16T01:00:00Z" }, 72, now), false);

  const store = createFakeStore({
    wallets: [{ user: "seeker1", earnedBalance: 0, escrowBalance: 300 }],
    topics: [
      { _id: "t-old", requestType: "Paid", status: "Delivered", deliveredAt: "2026-12-15T00:00:00Z" },
      { _id: "t-new", requestType: "Paid", status: "Delivered", deliveredAt: "2026-12-18T12:00:00Z" },
    ],
    escrows: [{ _id: "e-old", topic: "t-old", seeker: "seeker1", helper: "helper1", amount: 300, paymentStatus: "funded" }],
    profiles: [],
    settings: { key: "default", commissionPercent: 10 },
    transactions: [],
  });

  const summary = await autoConfirmExpiredDeliveries({ ...store.deps, autoConfirmHours: 72, now });
  assert.deepEqual(summary, { checked: 1, confirmed: 1, errors: [] });
  assert.equal(store.getState().topics.find((t) => t._id === "t-old").status, "Completed");
  assert.equal(store.getState().topics.find((t) => t._id === "t-new").status, "Delivered");
});
