import fs from "node:fs";
import { clean } from "./sync.mjs";
export const indicators = [
  "README.md",
  "LICENSE",
  "SECURITY.md",
  ".github/workflows/ci.yml",
  ".github/dependabot.yml",
];
export const key = (r) => r.id || r.url;
export function validateCalendar(d) {
  const ordered = [...d.days].sort(([a], [b]) => a.localeCompare(b));
  if (
    !ordered.length ||
    ordered.some(
      ([day, v], i) =>
        !Number.isSafeInteger(v) ||
        v < 0 ||
        !Number.isFinite(Date.parse(day)) ||
        (i && Date.parse(day) - Date.parse(ordered[i - 1][0]) !== 86400000),
    )
  )
    throw Error("Invalid or incomplete contribution calendar");
  const total = ordered.reduce((sum, [, n]) => sum + n, 0);
  return { days: ordered, total, githubHeadline: d.githubHeadline ?? d.total };
}
export function annual(d) {
  const years = { ...d.years };
  for (const [year, rows] of [
    [String(+d.asOf.slice(0, 4) - 1), d.prior],
    [d.asOf.slice(0, 4), d.days],
  ]) {
    const counts = Array(12).fill(0);
    for (const [day, n] of rows || [])
      if (day.startsWith(year) && day <= d.asOf)
        counts[Number(day.slice(5, 7)) - 1] += n;
    if (rows?.length) years[year] = counts;
  }
  return years;
}
export function difference(before, after) {
  const old = new Map(before.map((r) => [key(r), r])),
    now = new Map(after.map((r) => [key(r), r]));
  const changes = [];
  for (const [k, r] of now) {
    const b = old.get(k);
    if (!b) changes.push("Discovered " + r.name);
    else {
      if (b.name !== r.name)
        changes.push("Renamed " + b.name + " to " + r.name);
      if (!!b.isArchived !== !!r.isArchived)
        changes.push((r.isArchived ? "Archived " : "Reopened ") + r.name);
      if (r.release && b.release !== r.release)
        changes.push("Released " + r.name + " " + clean(r.release, 32));
    }
  }
  for (const [k, r] of old)
    if (!now.has(k)) changes.push("No longer public or owned: " + r.name);
  return changes;
}
export function review(c, d, previous) {
  const repos = d.repositories.filter((r) => !r.isFork && !r.isPrivate);
  const days = (s) =>
    (Date.parse(d.asOf) - Date.parse(s.slice(0, 10))) / 86400000;
  const files = repos
    .filter((r) => r.files)
    .map((r) => ({ ...r, score: indicators.filter((p) => r.files[p]).length }));
  const changes = previous ? difference(previous, repos) : [];
  const active = repos.filter((r) => !r.isArchived);
  const idle = active.filter(
    (r) => r.pushedAt && days(r.pushedAt) > c.review.inactiveDays,
  );
  const recent = active.filter((r) =>
    r.createdAt.startsWith(d.asOf.slice(0, 7)),
  );
  const times = active
    .flatMap((r) => r.closedHours || [])
    .filter((n) => n >= 0)
    .sort((a, b) => a - b);
  const resolution = times.length
    ? (times[Math.floor((times.length - 1) / 2)] +
        times[Math.floor(times.length / 2)]) /
      2
    : null;
  const releases = active.reduce((s, r) => s + (r.release90 || 0), 0);
  const needsReview = days(c.review.lastReviewed) >= c.review.reviewDays;
  return {
    files,
    changes,
    active,
    idle,
    recent,
    resolution,
    count: times.length,
    releases: active.some((r) => r.release90 != null) ? releases : null,
    needsReview,
    sites: Object.entries(d.sites || {}),
  };
}
export function reports(c, d, m) {
  const folder = "profile/reports",
    month = d.asOf.slice(0, 7);
  fs.mkdirSync(folder, { recursive: true });
  const load = (f, def) =>
    fs.existsSync(f) ? JSON.parse(fs.readFileSync(f)) : def;
  const baseline = load("profile/snapshot.json", {}),
    prev = load(
      folder + "/index.json",
      baseline.username === d.username
        ? baseline.repositories?.filter((r) => !r.isFork)
        : null,
    );
  const r = review(c, d, prev);
  const old = load(folder + "/changes.json", []);
  const log = [
    ...new Set([...r.changes.map((s) => d.asOf + " · " + s), ...old]),
  ].slice(0, 250);
  const index = d.repositories
    .filter((x) => !x.isFork)
    .map(({ id, url, name, isArchived, release }) => ({
      id,
      url,
      name,
      isArchived,
      release,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
  if (!d.partial) {
    fs.writeFileSync(folder + "/index.json", JSON.stringify(index, null, 1));
    fs.writeFileSync(folder + "/changes.json", JSON.stringify(log, null, 1));
    fs.writeFileSync(
      folder + "/backup-" + month + ".json",
      JSON.stringify({
        date: d.asOf,
        observations: m.history.filter((x) => x.date.startsWith(month)),
        repositories: index,
      }),
    );
  }
  const md = (t) =>
    String(t)
      .replace(/[<>\x60|[\]\\]/g, "")
      .replace(/\s+/g, " ");
  const list = (arr) =>
    arr.length
      ? arr.map((t) => "- " + md(t)).join("\n")
      : "No recorded changes.";
  const summary = [
    "# Development report · " + month,
    "Through " +
      d.asOf +
      " UTC. " +
      (d.partial ? "Public snapshot." : "Authenticated public data."),
    "## Activity",
    m.monthly.total +
      " contributions on " +
      m.monthly.active +
      " days. " +
      r.active.length +
      " active public originals. " +
      r.recent.length +
      " new active repositories this month.",
    "## Newly created",
    list(r.recent.map((x) => x.name)),
    "## Maintenance",
    r.idle.length +
      " non-archived repositories without a push in " +
      c.review.inactiveDays +
      " days. Inactivity alone does not establish abandonment.",
    list(r.idle.map((x) => x.name + " · " + x.pushedAt.slice(0, 10))),
    r.resolution == null
      ? "No observed issue closure sample."
      : "Median issue lifetime " +
        r.resolution.toFixed(1) +
        " hours across " +
        r.count +
        " closures. Up to 20 recent closures per repository.",
    r.releases == null
      ? "Release frequency awaits an authenticated refresh."
      : r.releases +
        " published releases observed over 90 days. Up to 20 releases per repository.",
    "## File presence",
    "One point per exact path. " +
      indicators.join(", ") +
      ". A file score does not establish the effectiveness of a control.",
    list(
      r.files.map(
        (x) =>
          x.name +
          " · " +
          x.score +
          "/5 · " +
          indicators.filter((p) => x.files[p]).join(", "),
      ),
    ),
    "## Site checks",
    list(r.sites.map(([url, status]) => url + " · " + status)),
    "## Data quality",
    "Daily sum " +
      d.total +
      ". GitHub headline " +
      d.githubHeadline +
      ". Date range " +
      d.days[0][0] +
      " through " +
      d.days.at(-1)[0] +
      ".",
    r.needsReview
      ? "Review availability, certifications and manually entered details."
      : "Personal information last reviewed " + c.review.lastReviewed + ".",
    "## Repository changes",
    list(log.filter((s) => s.startsWith(month))),
  ];
  fs.writeFileSync(folder + "/" + month + ".md", summary.join("\n\n") + "\n");
  fs.writeFileSync(
    folder + "/CHANGELOG.md",
    "# Public repository changes\n\n" +
      (log.length
        ? list(log)
        : "Initial inventory recorded on " +
          d.asOf +
          ". Future refreshes compare stable repository IDs.") +
      "\n",
  );
  if (r.needsReview)
    console.warn("::warning::Review personal profile information");
  return r;
}
