import test from "node:test";
import assert from "node:assert/strict";
import { analyse } from "./metrics.mjs";

function fixture(overrides = {}) {
  return {
    asOf: "2027-01-01",
    days: [
      ["2026-12-26", 2],
      ["2026-12-28", 3],
      ["2026-12-31", 5],
    ],
    repositories: [],
    stars: 0,
    repos: 0,
    languages: {},
    prior: [],
    allPR: 0,
    merged: 0,
    username: "tester",
    ...overrides,
  };
}

test("weekly metrics cover exactly seven UTC dates across a year boundary", () => {
  const result = analyse(fixture());
  assert.equal(result.weekly.total, 10);
  assert.equal(result.weekly.active, 3);
  assert.deepEqual(result.weekly.peak, ["2026-12-31", 5]);
});

test("weekly metrics fill missing calendar dates with zero", () => {
  const result = analyse(fixture({ days: [["2027-01-01", 4]] }));
  assert.equal(result.weekly.total, 4);
  assert.equal(result.weekly.active, 1);
  assert.deepEqual(result.weekly.peak, ["2027-01-01", 4]);
});

test("weekly metrics include the as-of date and exclude older activity", () => {
  const result = analyse(
    fixture({
      days: [
        ["2026-12-25", 99],
        ["2026-12-26", 1],
        ["2027-01-01", 2],
        ["2027-01-02", 500],
      ],
    }),
  );
  assert.equal(result.weekly.total, 3);
  assert.equal(result.weekly.active, 2);
});
