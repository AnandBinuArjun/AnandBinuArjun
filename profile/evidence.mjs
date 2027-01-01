import { portfolio } from "./signals.mjs";
import fs from "node:fs";
export function parseMatrix(text, date) {
  const rows = [
    ...text.matchAll(/^\| ([A-Za-z &-]+) \| (\d+) \| (T[\d., T]+) \|/gm),
  ].map(([, name, n, ids]) => [name, +n, ids.split(/, */)]);
  const rules = [...text.matchAll(/^\| `([\w-]+)` \| (T[\d.]+) \|/gm)].map(
    (m) => m[1],
  );
  const total = new Set(rules).size;
  const count = new Set(rows.flatMap((r) => r[2])).size;
  const summary = text.match(
    /Rules: (\d+) \| Distinct technique IDs: (\d+) \| Tactics: (\d+)/,
  );
  if (
    !total ||
    !summary ||
    total !== +summary[1] ||
    count !== +summary[2] ||
    rows.length !== +summary[3]
  )
    throw Error("Incomplete ATT&CK source");
  const families = {};
  for (const id of new Set(rules)) {
    const k = id.split("-")[0];
    families[k] = (families[k] || 0) + 1;
  }
  return { rows, total, count, families, date };
}
export async function refreshMatrix(c, d, query) {
  const repo = d.repositories.find((r) => r.name === c.review.showcase[2][2]);
  if (!repo || repo.isArchived) return;
  try {
    const response = await query(
      'query($id:ID!){node(id:$id){... on Repository{object(expression:"HEAD:docs/ATTACK_COVERAGE.md"){... on Blob{text}}}}}',
      { id: repo.id },
    );
    d.matrix = parseMatrix(response.node.object.text, d.asOf);
  } catch {
    console.warn("::warning::Using the last dated ATT&CK snapshot");
  }
}
export function evidence(c, d, m, a) {
  const matrix = d.matrix || JSON.parse(fs.readFileSync("profile/matrix.json"));
  const recent = a.active.filter(
    (r) => r.name.toLowerCase() !== c.username.toLowerCase(),
  );
  const roles = c.review.showcase
    .map(([area, name, repo, path, problem, decision, result], i) => {
      const main = recent.find((r) => r.name === repo);
      const matches = recent
        .map((r) => {
          const words = [r.name, r.description, ...(r.tags || [])]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();
          const hits = c.review.keywords[i].filter((t) => words.includes(t));
          return { r, hits };
        })
        .filter((v) => v.r !== main && v.hits.length)
        .sort(
          (x, y) =>
            y.hits.length - x.hits.length ||
            String(y.r.pushedAt).localeCompare(String(x.r.pushedAt)),
        );
      const r = main || matches.shift()?.r;
      if (!r) return null;
      return {
        area,
        name: main ? name : r.name,
        r,
        link: main ? r.url + "/blob/" + (r.oid || "HEAD") + "/" + path : r.url,
        problem: main ? problem : "Suggested from public repository metadata.",
        decision: main ? decision : r.description || r.name,
        result: main
          ? result
          : "Review the repository for implementation details.",
        related: matches.slice(0, 2),
      };
    })
    .filter(Boolean);
  const momentum = recent
    .filter((r) => r.sampleDates?.length)
    .map((r) => {
      const weeks = Array(8).fill(0);
      for (const date of r.sampleDates) {
        const days = (Date.parse(d.asOf) - Date.parse(date)) / 86400000;
        if (days >= 0 && days < 56) weeks[7 - Math.floor(days / 7)]++;
      }
      const sum = (x) => x.reduce((s, n) => s + n, 0);
      return {
        name: r.name,
        url: r.url,
        weeks,
        current: sum(weeks.slice(4)),
        previous: sum(weeks.slice(0, 4)),
      };
    })
    .filter((r) => r.previous + r.current)
    .sort((x, y) => y.current - x.current || y.previous - x.previous);
  const timeline = m.history.flatMap((row, i, all) => {
    const prior = all[i - 1]?.tools || [];
    const added = row.tools.filter((x) => !prior.includes(x)),
      removed = prior.filter((x) => !row.tools.includes(x));
    return added.length || removed.length
      ? [{ date: row.date, added, removed, baseline: i === 0 }]
      : [];
  });
  return {
    matrix,
    roles,
    momentum,
    timeline,
    auto: portfolio(
      c,
      { ...d, repositories: d.repositories || a.active },
      matrix,
    ),
  };
}
export async function documents(c, d, info) {
  const { default: PDF } = await import("pdfkit");
  const { finished } = await import("node:stream/promises");
  const { matrix, roles, momentum, timeline } = info;
  if (d.matrix && !d.partial)
    fs.writeFileSync(
      "profile/matrix.json",
      JSON.stringify(matrix, null, 2) + "\n",
    );
  const md = [
    "# Engineering evidence",
    "## Security topics",
    "Each link identifies a project that mentions the topic. These are documentation matches, not proficiency scores.",
    ...info.auto.skills.map(
      (x) =>
        "- " +
        x.area +
        " · [" +
        x.v.name +
        "](" +
        x.url +
        ") · " +
        x.hits.join(", "),
    ),
    "## Project selection",
    "The featured list prioritises different security areas. It weighs reviewed source files, relevant documentation, rule definitions, recent activity, public maintenance files and pins. Scores are selection weights only.",
    ...info.auto.ranked.map(
      (v) =>
        "- [" + v.name + "](" + v.r.url + ") · " + v.primary + " · " + v.score,
    ),
    "## Shared technologies",
    ...info.auto.routes.map(
      ([t, vs]) =>
        "- " +
        t +
        " · " +
        vs.map((v) => "[" + v.name + "](" + v.r.url + ")").join(", "),
    ),
    "## Documented detections",
    info.auto.detail +
      " Counts cover recognised definitions only. Rule IDs are counted per project. Technique IDs are deduplicated across projects. Lab mappings are not live alerts.",
    ...info.auto.sources.flatMap((s) => [
      "### [" +
        s.name +
        "](" +
        s.url +
        ") · " +
        s.kind +
        " · " +
        s.total +
        " · " +
        s.date,
      s.ids.join(", "),
      ...(s.files || []).map(
        (f) => "- [" + f.id + "](" + f.url + ") " + f.ids.join(", "),
      ),
    ]),
    "## Scan scope",
    (d.repositories || []).filter((r) => r.signals).length +
      " public repository file sets checked. Up to 6 evidence files and 2 dependency manifests per selected project. A missing result does not imply the absence of a control or rule.",
    ...d.repositories
      .filter((r) => r.signals?.partial)
      .map((r) => "- Partial scan · " + r.name),

    "Repository snapshot through " +
      d.asOf +
      ". Commit samples cover up to 30 recent commits per repository. Weeks run from oldest to newest.",
    "## Project momentum",
    ...momentum.map(
      (r) => "- [" + r.name + "](" + r.url + ") · " + r.weeks.join(" / "),
    ),
    "## Displayed stack history",
    ...timeline.map(
      (e) =>
        "- " +
        e.date +
        " · " +
        (e.baseline ? "Baseline" : "Entered") +
        " · " +
        (e.added.join(", ") || "none") +
        " · Left · " +
        (e.removed.join(", ") || "none"),
    ),
    "## CyberRange rule mappings",
    "[Source matrix](" +
      c.links.GitHub +
      "/Cyber-RANGE-Enterprise/blob/main/docs/ATTACK_COVERAGE.md) · " +
      matrix.date +
      ". These rules use synthetic fixtures. Results do not measure production performance.",
    ...matrix.rows.map(
      ([n, k, t]) => "- " + n + " · " + k + " rules · " + t.join(", "),
    ),
  ];
  fs.writeFileSync("profile/reports/Evidence.md", md.join("\n\n") + "\n");
  const pdf = new PDF({
    size: "A4",
    margin: 0,
    autoFirstPage: false,
    info: {
      Title: "Security engineering projects",
      CreationDate: new Date(d.asOf),
    },
  });
  const stream = fs.createWriteStream("profile/exports/Project-Catalogue.pdf");
  pdf.pipe(stream);
  const red = "#a20d19",
    ink = "#210b0f",
    muted = "#765852";
  function line(y, t, size = 12, col = ink, bold = false, link) {
    pdf
      .font(bold ? "Helvetica-Bold" : "Helvetica")
      .fontSize(size)
      .fillColor(col)
      .text(t, 44, y, { width: 505, lineGap: 3, link, underline: !!link });
  }
  for (const [i, v] of roles.entries()) {
    pdf.addPage();
    pdf.rect(0, 0, 596, 842).fill("#fffaf6");
    for (let k = 0; k < 4; k++)
      pdf.rect(44 + 15 * k, 42, 10, 10).fill(k <= i ? red : "#ead3cc");
    line(
      72,
      c.fullName +
        "    /    SECURITY ENGINEERING                                       " +
        (i + 1) +
        " of " +
        roles.length,
      11,
      muted,
      true,
    );
    line(121, v.area, 27, ink, true);
    line(169, v.name.slice(0, 43), 18, red, true, v.r.url);
    line(
      202,
      [
        v.r.language,
        "Last push " + v.r.pushedAt?.slice(0, 10),
        v.r.stars + " stars",
      ]
        .filter(Boolean)
        .join("    /    "),
      11,
      muted,
    );
    for (const [j, [title, s]] of [
      ["Problem", v.problem],
      ["Design decision", v.decision],
      ["Evidence and limits", v.result],
    ].entries()) {
      line(258 + j * 95, title.toUpperCase(), 10, red, true);
      line(279 + j * 95, s.slice(0, 140), 13);
    }
    line(546, "Open supporting source", 13, red, true, v.link);
    if (v.related.length)
      line(611, "SUGGESTED FROM REPOSITORY KEYWORDS", 10, muted, true);
    v.related.forEach(({ r, hits }, k) =>
      line(
        641 + k * 40,
        r.name.slice(0, 46) + "    /    " + hits.slice(0, 2).join(", "),
        12,
        ink,
        false,
        r.url,
      ),
    );
    line(
      770,
      "Repository data through " + d.asOf + "     /     " + c.username,
      10,
      muted,
      false,
      c.links.GitHub,
    );
  }
  if (!roles.length) {
    pdf.addPage();
    line(80, "No matching public projects available.");
  }
  pdf.end();
  await finished(stream);
}
