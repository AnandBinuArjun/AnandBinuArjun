import { test } from "node:test";
import assert from "node:assert/strict";
import { parseMatrix, evidence, refreshMatrix } from "./evidence.mjs";
import fs from "node:fs";
const c = JSON.parse(fs.readFileSync("profile/config.json"));
const text =
  "Rules: 1 | Distinct technique IDs: 1 | Tactics: 1\n| Discovery | 1 | T1033 |\n| `WIN-USER` | T1033 | Test |";
test("matrix parser checks reported totals and source families", () => {
  assert.equal(parseMatrix(text, "2026-12-28").families.WIN, 1);
  assert.throws(() =>
    parseMatrix(text.replace("Rules: 1", "Rules: 2"), "2026-12-28"),
  );
});
test("refresh accepts a documented matrix and keeps dated fallback on failure", async () => {
  const d = {
    repositories: [{ name: "Cyber-RANGE-Enterprise", id: "x" }],
    asOf: "2026-12-28",
  };
  await refreshMatrix(c, d, async () => ({ node: { object: { text } } }));
  assert.equal(d.matrix.total, 1);
  await refreshMatrix(c, d, async () => ({ node: null }));
  assert.equal(d.matrix.date, d.asOf);
});
test("momentum boundaries, role relevance and stack changes", () => {
  const r = {
    name: "cloud-logs",
    url: "https://github.com/example/cloud-logs",
    sampleDates: [
      "2026-12-28",
      "2026-12-01",
      "2026-11-30",
      "2026-11-03",
      "2026-11-02",
    ],
  };
  const e = evidence(
    c,
    { asOf: "2026-12-28" },
    {
      history: [
        { date: "2026-12-27", tools: ["Go"] },
        { date: "2026-12-28", tools: ["Rust"] },
      ],
    },
    { active: [r] },
  );
  assert.deepEqual(e.timeline[1].removed, ["Go"]);
  assert.deepEqual(e.timeline[1].added, ["Rust"]);
  assert.equal(e.momentum[0].current, 2);
  assert.equal(e.momentum[0].previous, 2);
  assert.equal(e.roles[0].area, "Cloud security");
});
