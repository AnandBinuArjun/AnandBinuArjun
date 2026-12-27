import test from "node:test";
import assert from "node:assert/strict";
import { difference, review, annual, validateCalendar } from "./review.mjs";
import { choose } from "./sync.mjs";
test("preserves conflicting headline and rejects gaps and duplicates", () => {
  const days = [
    ["2026-01-02", 3],
    ["2026-01-01", 1],
  ];
  const d = validateCalendar({ days, total: 5 });
  assert.equal(d.githubHeadline, 5);
  assert.equal(d.total, 4);
  for (const last of ["2026-01-02", "2026-01-04"])
    assert.throws(() => validateCalendar({ days: [days[0], [last, 2]] }));
  assert.equal(annual({ ...d, asOf: "2026-01-02" })[2026][0], 4);
});
test("repository IDs distinguish renames, archives and loss of public access", () => {
  assert.deepEqual(
    difference(
      [
        { id: 1, name: "a" },
        { id: 2, name: "b" },
      ],
      [{ id: 1, name: "c", isArchived: true }],
    ),
    ["Renamed a to c", "Archived c", "No longer public or owned: b"],
  );
});
test("exclude private and archived work from selections and active metrics", () => {
  const repo = {
    name: "a",
    createdAt: "2025-01-01",
    pushedAt: "2026-01-01",
    closedHours: [5, 1],
    release90: 2,
  };
  const data = {
    asOf: "2026-12-27",
    repositories: [
      repo,
      { ...repo, name: "b", isPrivate: true },
      { ...repo, name: "c", isArchived: true },
    ],
  };
  const config = {
    username: "user",
    projects: [],
    sync: { featured: [] },
    review: { inactiveDays: 180, lastReviewed: "2026-01-01", reviewDays: 90 },
  };
  const r = review(config, data);
  assert.deepEqual(choose(config, data), [repo]);
  assert.deepEqual(
    [r.idle.length, r.releases, r.resolution, r.needsReview],
    [1, 2, 3, true],
  );
});
