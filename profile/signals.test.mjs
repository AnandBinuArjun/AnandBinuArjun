import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { ranking, portfolio, signals, collect } from "./signals.mjs";
const read = (name) => JSON.parse(fs.readFileSync("profile/" + name + ".json"));
const c = read("config"),
  snapshot = read("snapshot"),
  matrix = read("matrix");
const make = (name, docs) => ({
  name,
  url: "https://github.com/example/" + name,
  signals: signals({ "README.md": docs }),
  pushedAt: "2026-12-12",
});
test("documented matrix and cloud mappings count shared IDs once", () => {
  const out = portfolio(c, snapshot, matrix);
  assert.deepEqual([out.projects, out.total, out.ids.length], [2, 59, 41]);
  const next = portfolio(
    c,
    {
      ...snapshot,
      repositories: snapshot.repositories.filter(
        (r) => r.name !== "cloundsentinel",
      ),
    },
    matrix,
  );
  assert.deepEqual([next.projects, next.total, next.ids.length], [1, 50, 40]);
  assert.notEqual(next.detail, out.detail);
});
test("a documented project changes rankings, topics and routes without manual edits", () => {
  const a = make("one", "FastAPI Snort"),
    b = make("two", "FastAPI Azure"),
    d = { asOf: "2026-12-28", repositories: [a, b] };
  const first = portfolio(c, d, null);
  assert(first.routes.some(([name]) => name === "FastAPI"));
  const fresh = make("new", "Redis DFIR STIX IAM Docker cloud security");
  d.repositories.push(fresh);
  const second = portfolio(c, d, null);
  assert.equal(second.ranked[0].r.name, "new");
  assert.notEqual(second.summary, first.summary);
  assert(second.skills.some((x) => x.area === "Digital forensics"));
  fresh.isPrivate = true;
  assert.equal(ranking(c, d).length, 2);
});
test("README examples, planned work, links and fixtures do not count as rule files", async () => {
  const s = signals({
    "README.md": "Example T0001\n- [ ] Add Sigma detection rules",
  });
  assert.equal(s.rules.length, 0);
  assert.equal(s.skills.length, 0);
  let calls = 0;
  const paths = [
    "fixtures/rules/a.yml",
    "examples/yara/b.yar",
    "docs/notes.md",
    "README.md",
  ];
  const result = await collect(
    paths.map((path, i) => ({
      path,
      type: "blob",
      size: 60,
      mode: i === 3 ? "120000" : "100644",
    })),
    async () => {
      calls++;
    },
  );
  assert.equal(calls, 0);
  assert.deepEqual(result.rules, []);
});
test("missing documentation leaves no invented project skills", () => {
  const out = portfolio(c, { repositories: [], asOf: "2026-12-28" }, null);
  assert.deepEqual(out.skills, []);
  assert.equal(out.total, 0);
  assert.equal(out.routes.length, 0);
});

test("evidence collection caps blob requests and marks the scan partial", async () => {
  const tree = Array.from({ length: 5 }, (_, i) => ({
    path: "rules/rule-" + i + ".yml",
    type: "blob",
    mode: "100644",
    size: 80,
    sha: "blob-" + i,
  }));
  const calls = [];
  const result = await collect(tree, async (path) => {
    calls.push(path);
    return {
      encoding: "base64",
      content: Buffer.from("logsource:\n  product: windows\ndetection:\n  condition: selection\n").toString("base64"),
    };
  }, 2);
  assert.equal(calls.length, 2);
  assert.equal(result.partial, true);
});
