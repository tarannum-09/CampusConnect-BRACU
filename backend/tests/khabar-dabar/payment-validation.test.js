// These tests check that only matching, successful BDT transactions can confirm an order.
import assert from "node:assert/strict";
import test from "node:test";
import { paymentMatchesOrder } from "../../controllers/khabar-dabar/payment-callback.controller.js";
import { normalizePhone } from "../../controllers/khabar-dabar/payment.controller.js";
import { parseMealHours, parseSharedMealHours } from "../../controllers/khabar-dabar/menu-hours.controller.js";
import {
  CATEGORIES,
  DEFAULT_MEAL_HOURS,
  getActiveMealHours,
  getCurrentMealHours,
  getCurrentSharedMealHours,
  isMealOpen,
  mealAvailabilityMessage,
  normalizeMealCategory,
} from "../../config/khabar-dabar/constants.js";
import { KdOrder } from "../../models/khabar-dabar/order.model.js";
import { KdMenuHours } from "../../models/khabar-dabar/menu-hours.model.js";

const order = { totalAmount: 12.34, paymentTransactionId: "KD-test-transaction" };
const validationId = "sandbox-validation";
const validPayment = {
  status: "VALID",
  tran_id: order.paymentTransactionId,
  val_id: validationId,
  amount: "12.34",
  currency: "BDT",
  currency_type: "BDT",
};

test("accepts a validated transaction matching order, amount and currency", () => {
  assert.equal(paymentMatchesOrder(order, validationId, validPayment), true);
  assert.equal(paymentMatchesOrder(order, validationId, { ...validPayment, status: "VALIDATED" }), true);
});

test("rejects a transaction with a different order ID", () => {
  assert.equal(paymentMatchesOrder(order, validationId, { ...validPayment, tran_id: "another-order" }), false);
});

test("rejects an incorrect amount or currency", () => {
  assert.equal(paymentMatchesOrder(order, validationId, { ...validPayment, amount: "12.33" }), false);
  assert.equal(paymentMatchesOrder(order, validationId, { ...validPayment, currency: "USD" }), false);
});

test("rejects failed transactions and a different validation ID", () => {
  assert.equal(paymentMatchesOrder(order, validationId, { ...validPayment, status: "FAILED" }), false);
  assert.equal(paymentMatchesOrder(order, "different-validation", validPayment), false);
  assert.equal(paymentMatchesOrder(order, validationId, null), false);
});

test("normalizes local and international mobile numbers", () => {
  assert.equal(normalizePhone("019-123 45678"), "01912345678");
  assert.equal(normalizePhone("+880 (1712) 345678"), "+8801712345678");
});

test("rejects phone numbers with an invalid digit count or letters", () => {
  assert.equal(normalizePhone("019---"), "");
  assert.equal(normalizePhone("01712abc5678"), "");
});

test("keeps pickup tokens absent until payment and unique only for string values", () => {
  const tokenPath = KdOrder.schema.path("pickupToken");
  assert.equal(tokenPath.options.default, undefined);
  assert.equal(tokenPath.options.unique, undefined);
  const tokenIndex = KdOrder.schema.indexes().find(([keys]) => keys.pickupToken === 1);
  assert.equal(tokenIndex[1].unique, true);
  assert.deepEqual(tokenIndex[1].partialFilterExpression, { pickupToken: { $type: "string" } });
});

test("keeps all menu categories open around the clock by default", () => {
  const lateNight = new Date("2026-12-06T22:00:00+06:00");
  for (const category of CATEGORIES) {
    const hours = DEFAULT_MEAL_HOURS.find((meal) => meal.category === category);
    assert.equal(isMealOpen(hours, lateNight), true);
  }
});

test("opens and closes meals at the configured Bangladesh-time minute boundaries", () => {
  const breakfast = { category: "Breakfast", startTime: "08:00", endTime: "10:00" };
  assert.equal(getCurrentMealHours([breakfast], new Date("2026-12-06T01:59:00Z"))[0].isOpen, false);
  assert.equal(getCurrentMealHours([breakfast], new Date("2026-12-06T02:00:00Z"))[0].isOpen, true);
  assert.equal(getCurrentMealHours([breakfast], new Date("2026-12-06T04:00:59Z"))[0].isOpen, true);
  assert.equal(getCurrentMealHours([breakfast], new Date("2026-12-06T04:01:00Z"))[0].isOpen, false);
});

test("requires one valid same-day window for each meal category", () => {
  const validHours = CATEGORIES.map((category) => ({ category, startTime: "08:00", endTime: "16:00" }));
  assert.equal(parseMealHours(validHours).meals.length, 3);
  assert.match(parseMealHours(validHours.slice(1)).error, /all three/);
  assert.match(parseMealHours([{ ...validHours[0], endTime: "08:00" }, ...validHours.slice(1)]).error, /start before it ends/);
});

test("reports a useful validation error when a food has no matching meal schedule", () => {
  assert.match(
    mealAvailabilityMessage(undefined, { name: "Old menu item", category: "Snack" }),
    /Old menu item has unsupported category "Snack".*Breakfast, Lunch, Kebab\/Snack/
  );
});

test("matches legacy meal categories with different casing or outer spaces", () => {
  assert.equal(normalizeMealCategory(" Lunch "), "Lunch");
  assert.equal(normalizeMealCategory("lunch"), "Lunch");
  assert.equal(normalizeMealCategory("Snack"), "");
});

test("uses one shared window for every meal when shared mode is active", () => {
  const schedule = {
    mode: "shared",
    meals: DEFAULT_MEAL_HOURS,
    sharedHours: { startTime: "10:00", endTime: "11:00" },
  };
  const activeHours = getActiveMealHours(schedule, new Date("2026-12-06T04:30:00Z"));
  assert.deepEqual(activeHours.map((meal) => meal.category), CATEGORIES);
  assert.ok(activeHours.every((meal) => meal.startTime === "10:00" && meal.endTime === "11:00" && meal.isOpen));
});

test("uses each meal's own window in individual mode", () => {
  const schedule = {
    mode: "individual",
    meals: [
      { category: "Breakfast", startTime: "08:00", endTime: "09:00" },
      { category: "Lunch", startTime: "10:00", endTime: "11:00" },
      { category: "Kebab/Snack", startTime: "12:00", endTime: "13:00" },
    ],
    sharedHours: { startTime: "00:00", endTime: "23:59" },
  };
  const activeHours = getActiveMealHours(schedule, new Date("2026-12-06T04:30:00Z"));
  assert.deepEqual(activeHours.map((meal) => meal.isOpen), [false, true, false]);
});

test("validates the shared all-meal time window", () => {
  assert.deepEqual(parseSharedMealHours({ startTime: "08:00", endTime: "16:00" }).sharedHours, {
    startTime: "08:00",
    endTime: "16:00",
  });
  assert.deepEqual(parseSharedMealHours({ startTime: "17:00", endTime: "05:00" }).sharedHours, {
    startTime: "17:00",
    endTime: "05:00",
  });
  assert.match(parseSharedMealHours({ startTime: "05:00", endTime: "05:00" }).error, /must be different/);
});

test("keeps all meals open across midnight for a shared overnight window", () => {
  const schedule = {
    mode: "shared",
    sharedHours: { startTime: "17:00", endTime: "05:00" },
  };
  const atStart = getActiveMealHours(schedule, new Date("2026-12-06T11:00:00Z"));
  const beforeEnd = getActiveMealHours(schedule, new Date("2026-12-06T22:59:00Z"));
  const atEnd = getActiveMealHours(schedule, new Date("2026-12-06T23:00:00Z"));
  const afterEnd = getActiveMealHours(schedule, new Date("2026-12-07T00:00:00Z"));
  assert.ok(atStart.every((meal) => meal.isOpen));
  assert.ok(beforeEnd.every((meal) => meal.isOpen));
  assert.ok(atEnd.every((meal) => meal.isOpen));
  assert.ok(afterEnd.every((meal) => !meal.isOpen));
});

test("returns plain hours from Mongoose schedule subdocuments", () => {
  const schedule = new KdMenuHours({
    _id: "daily",
    mode: "shared",
    meals: DEFAULT_MEAL_HOURS,
    sharedHours: { startTime: "17:00", endTime: "05:00" },
  });
  const now = new Date("2026-12-06T17:00:00Z");
  assert.deepEqual(getActiveMealHours(schedule, now), CATEGORIES.map((category) => ({
    category,
    startTime: "17:00",
    endTime: "05:00",
    isOpen: true,
  })));
  assert.deepEqual(getCurrentSharedMealHours(schedule.sharedHours, now), {
    startTime: "17:00",
    endTime: "05:00",
    isOpen: true,
  });
});
