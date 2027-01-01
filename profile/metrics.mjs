export function analyse(d, previous = [], tools = []) {
  const iso = d.asOf,
    year = iso.slice(0, 4),
    month = iso.slice(0, 7),
    repos = d.repositories.filter((r) => !r.isFork);
  const days = d.days.filter(([day]) => day <= iso);
  const sum = (list) => list.reduce((s, [, n]) => s + n, 0);
  const series = (list, n, group) =>
    list.reduce((a, [day, count]) => {
      a[group(day)] += count;
      return a;
    }, Array(n).fill(0));
  const weekdays = series(days, 7, (s) => (new Date(s).getUTCDay() + 6) % 7);
  const best = (list) => list.indexOf(Math.max(...list));
  let idle = 0,
    quiet = 0;
  for (const [, n] of days) {
    idle = n ? 0 : idle + 1;
    quiet = Math.max(quiet, idle);
  }
  const months = [...new Set(days.map(([s]) => s.slice(0, 7)))].slice(-12);
  const totals = months.map((m) => sum(days.filter(([s]) => s.startsWith(m))));
  const past = previous
    .filter((x) => x.date < iso)
    .sort((a, b) => a.date.localeCompare(b.date));
  const baseline = past[0];
  const languages = Object.entries(d.languages).sort((a, b) => b[1] - a[1]);
  const latest = {
    date: iso,
    stars: d.stars,
    repos: d.repos,
    tools: [...new Set(tools)].sort(),
    languages: d.languages,
    releases: repos.reduce((s, r) => s + (r.releases || 0), 0),
  };
  const history = d.partial ? previous : [...past.slice(-399), latest];
  const firstSeen = tools.filter(
    (t) => baseline && !past.some((x) => x.tools.includes(t)),
  );
  function period(prefix) {
    const rows = days.filter(([s]) => s.startsWith(prefix)),
      prior = (d.prior || []).filter(
        ([s]) =>
          s.slice(5) <= iso.slice(5) &&
          (prefix === year || s.slice(5, 7) === month.slice(5)),
      );
    const last = past.filter((x) => x.date < prefix).at(-1);
    const delta =
      last &&
      latest.date.slice(0, prefix.length) === prefix &&
      new Date(prefix + (prefix.length === 4 ? "-01-01" : "-01")) -
        new Date(last.date) ===
        86400000;
    const peak = rows.slice().sort((a, b) => b[1] - a[1])[0];
    return {
      prefix,
      total: sum(rows),
      active: rows.filter((x) => x[1]).length,
      prior: prior.length ? sum(prior) : null,
      peak,
      created: repos.filter((r) => r.createdAt.startsWith(prefix)).length,
      stars: delta ? latest.stars - last.stars : null,
      releases: delta ? latest.releases - last.releases : null,
      newTools: delta
        ? latest.tools.filter((t) => !last.tools.includes(t))
        : null,
    };
  }
  // Build an exact seven-calendar-day UTC window, filling missing dates with zero.
  const end = new Date(`${iso}T00:00:00.000Z`);
  const weekRows = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(end);
    date.setUTCDate(end.getUTCDate() - (6 - index));
    const key = date.toISOString().slice(0, 10);
    return [key, days.find(([day]) => day === key)?.[1] ?? 0];
  });
  const weekly = {
    prefix: "last 7 days",
    total: sum(weekRows),
    active: weekRows.filter((x) => x[1]).length,
    prior: null,
    peak: weekRows.slice().sort((a, b) => b[1] - a[1])[0],
    created: repos.filter(
      (r) => r.createdAt >= (weekRows[0]?.[0] || iso) && r.createdAt <= iso,
    ).length,
    stars: null,
    releases: null,
    newTools: null,
  };
  return {
    months,
    totals,
    weekdays,
    quiet,
    bestMonth: months[best(totals)],
    weekday: [
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday",
      "Sunday",
    ][best(weekdays)],
    avg: Math.round(totals.reduce((a, b) => a + b, 0) / totals.length),
    recent: repos
      .filter(
        (r) =>
          !r.isArchived &&
          r.pushedAt &&
          r.name.toLowerCase() !== d.username.toLowerCase(),
      )
      .sort((a, b) => b.pushedAt.localeCompare(a.pushedAt)),
    languages,
    history,
    firstSeen,
    baseline,
    annual: period(year),
    monthly: period(month),
    weekly,
    accept: d.allPR ? Math.round((100 * d.merged) / d.allPR) + "%" : "—",
  };
}

export function occasion(c, date, createdAt) {
  const today = date.slice(5);
  return c.seasonal
    ? c.birthday === today
      ? "Birthday"
      : createdAt.slice(5, 10) === today
        ? "GitHub anniversary"
        : today === "12-25"
          ? "Christmas"
          : today === "01-01"
            ? "New year"
            : today === "11-01"
              ? "Kerala Day"
              : ""
    : "";
}
