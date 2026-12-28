import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { analyse } from "./metrics.mjs";
import { apply, choose, retry, https } from "./sync.mjs";
const read = (name) => JSON.parse(readFileSync("profile/" + name + ".json"));
const c = read("config"),
  d = read("snapshot");
test("public metadata, manual overrides, pin priority and safe links", () => {
  const a = structuredClone(d);
  a.pinned = ["cyfra", "Aegis"];
  const cfg = structuredClone(c);
  cfg.sync.featured = ["NadaVerse"];
  cfg.sync.rankSecurity = false;
  const selected = choose(cfg, a);
  assert.equal(selected[0].name, "NadaVerse");
  assert.equal(selected[1].name, "cyfra");
  assert.equal(new Set(selected.map((r) => r.url)).size, 4);
  a.profile.websiteUrl = "javascript:void(0)";
  assert.equal(apply(cfg, a).portfolio, c.portfolio);
  assert.equal(https("http://invalid"), null);
  assert.equal(apply(cfg, a).fullName, a.profile.name);
});
test("baselines require actual history, repeated refreshes do not duplicate dates", () => {
  const live = { ...d, partial: false };
  const now = analyse(live, [], ["Vue"]);
  assert.equal(now.annual.stars, null);
  assert.equal(now.history.length, 1);
  const old = { ...now.history[0], date: "2026-11-30", stars: d.stars - 2 };
  const next = analyse(live, [old, ...now.history], ["Vue", "Python"]);
  assert.equal(next.history.length, 2);
  assert.equal(next.monthly.stars, 2);
  assert.deepEqual(next.firstSeen, ["Python"]);
  assert.equal(
    next.monthly.total,
    d.days
      .filter(([s]) => s.startsWith("2026-12"))
      .reduce((n, a) => n + a[1], 0),
  );
});
test("transient failures retry, exhausted rate limits preserve previous output", async () => {
  let n = 0;
  const ok = await retry("test", {}, async () =>
    ++n === 1
      ? new Response("", { status: 503, headers: { "retry-after": "0" } })
      : Response.json({ ok: true }),
  );
  assert(ok.ok && n === 2);
  await assert.rejects(
    retry(
      "test",
      {},
      async () =>
        new Response("", {
          status: 403,
          headers: { "x-ratelimit-remaining": "0" },
        }),
    ),
    /budget/,
  );
});
import { occasion } from "./metrics.mjs";
test("birthday is active only on the configured month and day, in UTC", () => {
  const cfg = { birthday: "09-11", seasonal: true };
  assert.equal(occasion(cfg, "2027-09-11", "2017-11-22"), "Birthday");
  assert.equal(occasion(cfg, "2027-09-12", "2017-11-22"), "");
  assert.equal(occasion(cfg, "2027-11-22", "2017-11-22"), "GitHub anniversary");
  assert.equal(
    occasion({ ...cfg, seasonal: false }, "2027-09-11", "2017-11-22"),
    "",
  );
});
test("security showcase stays ahead of unrelated pins and replaces archived projects", () => {
  const live = structuredClone(d);
  live.pinned = ["NadaVerse"];
  const original = choose(c, live);
  assert.equal(original.length, 4);
  assert(original.every((r) => r.signals?.skills.length));
  assert(!original.some((r) => r.name === "NadaVerse"));
  original[0].isArchived = true;
  const next = choose(c, live);
  assert.equal(next.length, 4);
  assert.equal(next[0].name, original[1].name);
  assert(!next.some((r) => r.isArchived));
});
