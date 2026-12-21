// These unit tests verify Mates & Mobility area lookup, distance calculation, and match scoring.
import test from "node:test";
import assert from "node:assert/strict";
import { computeMatchScore, findAreaCoords, kmBetween } from "../../config/mates-mobility/constants.js";
import { isAdminUser } from "../../controllers/mates-mobility/helpers.js";

test("finds known BRACU and Dhaka area coordinates case-insensitively", () => {
  const area = findAreaCoords("  uttara ");
  assert.ok(area);
  assert.equal(area.name, "Uttara");
  assert.equal(typeof area.lat, "number");
});

test("computes positive kilometer distance between two distinct Dhaka areas", () => {
  const bracu = findAreaCoords("BRACU Merul Badda");
  const uttara = findAreaCoords("Uttara");
  const km = kmBetween(bracu.lat, bracu.lng, uttara.lat, uttara.lng);
  assert.ok(km > 10 && km < 20);
  assert.equal(kmBetween(bracu.lat, bracu.lng, bracu.lat, bracu.lng), 0);
});

test("computes rule-based match score from profile and post requirements", () => {
  const profile = {
    preferredArea: "Uttara",
    maxBudget: 300,
    gender: "Male",
    department: "CSE",
    preferredTime: "08:30",
    habits: { smoking: "Non-smoker", sleepSchedule: "Early bird", cleanliness: "Moderate" },
  };
  const strongPost = {
    category: "Transport",
    area: "Uttara",
    budget: 200,
    genderPreference: "Male",
    department: "CSE",
    eventTime: "08:15",
    habits: { smoking: "Non-smoker", sleepSchedule: "Early bird", cleanliness: "Moderate" },
  };
  const weakPost = {
    category: "Transport",
    area: "Motijheel",
    lat: 23.733,
    lng: 90.4172,
    budget: 900,
    genderPreference: "Female",
    department: "BBA",
    eventTime: "19:00",
    habits: { smoking: "Smoker", sleepSchedule: "Night owl", cleanliness: "Very tidy" },
  };

  const high = computeMatchScore(profile, strongPost);
  const low = computeMatchScore(profile, weakPost);
  assert.equal(high.score, 100);
  assert.equal(low.score, 0);
});

test("limits Mates moderation access to Mates admins and CampusConnect admins", () => {
  assert.equal(isAdminUser({ role: "campus_admin" }), true);
  assert.equal(isAdminUser({ role: "admin", section: "mates-mobility" }), true);
  assert.equal(isAdminUser({ role: "admin", section: "study" }), false);
  assert.equal(isAdminUser({ role: "student" }), false);
});
