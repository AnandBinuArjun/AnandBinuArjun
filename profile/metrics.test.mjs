import test from "node:test";
import assert from "node:assert/strict";
import { analyse } from "./metrics.mjs";

function fixture(days, repositories = [], asOf = days.at(-1)[0]) {
  return {
    asOf,
    days,
    repositories,
    languages: {},
    stars: 0,
    repos: 0,
    username: "example",
    allPR: 0,
    merged: 0,
  };
}

test("weekly metrics use exactly the latest seven calendar entries", () => {
  const days = Array.from({ length: 10 }, (_, i) => [
    `2026-12-${String(i + 22).padStart(2, "0")}`,
    i + 1,
  ]);
  const result = analyse(fixture(days));
  assert.equal(result.weekly.total, 4 + 5 + 6 + 7 + 8 + 9 + 10);
  assert.equal(result.weekly.active, 7);
  assert.deepEqual(result.weekly.peak, ["2026-12-31", 10]);
});

test("weekly metrics handle an empty day and a year boundary", () => {
  const days = [
    ["2026-12-26", 2],
    ["2026-12-27", 0],
    ["2026-12-28", 1],
    ["2026-12-29", 0],
    ["2026-12-30", 3],
    ["2026-12-31", 4],
    ["2027-01-01", 5],
  ];
  const result = analyse(fixture(days));
  assert.equal(result.weekly.total, 15);
  assert.equal(result.weekly.active, 5);
  assert.deepEqual(result.weekly.peak, ["2027-01-01", 5]);
});

test("weekly metrics support fewer than seven available days", () => {
  const result = analyse(fixture([
    ["2027-01-01", 3],
    ["2027-01-02", 0],
  ]));
  assert.equal(result.weekly.total, 3);
  assert.equal(result.weekly.active, 1);
  assert.deepEqual(result.weekly.peak, ["2027-01-01", 3]);
});

test("weekly new-repository count excludes pre-window and future creation dates", () => {
  const result = analyse(
    fixture(
      Array.from({ length: 10 }, (_, i) => [
        `2026-12-${String(i + 22).padStart(2, "0")}`,
        1,
      ]),
      [
        { isFork: false, createdAt: "2026-12-24" },
        { isFork: false, createdAt: "2026-12-29" },
        { isFork: false, createdAt: "2027-01-02" },
      ],
    ),
  );
  assert.equal(result.weekly.created, 1);
});

test("weekly metrics use the exact seven UTC calendar dates and zero-fill gaps", () => {
  const result = analyse(
    fixture(
      [
        ["2026-12-25", 99],
        ["2026-12-26", 2],
        ["2026-12-28", 3],
        ["2026-12-31", 5],
        ["2027-01-02", 500],
      ],
      [],
      "2027-01-01",
    ),
  );
  assert.equal(result.weekly.total, 10);
  assert.equal(result.weekly.active, 3);
  assert.deepEqual(result.weekly.peak, ["2026-12-31", 5]);
});

test("weekly new-repository counts exclude pre-window and future dates", () => {
  const result = analyse(
    fixture(
      [
        ["2026-12-26", 1],
        ["2026-12-27", 0],
        ["2026-12-28", 1],
        ["2026-12-29", 0],
        ["2026-12-30", 1],
        ["2026-12-31", 1],
        ["2027-01-01", 1],
      ],
      [
        { isFork: false, createdAt: "2026-12-25" },
        { isFork: false, createdAt: "2026-12-29" },
        { isFork: false, createdAt: "2027-01-02" },
      ],
    ),
  );
  assert.equal(result.weekly.created, 1);
});
