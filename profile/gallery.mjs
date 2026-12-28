import { panels } from "./panels.mjs";
import { annual, indicators } from "./review.mjs";
export async function gallery(ctx) {
  const {
    c,
    d,
    a,
    read,
    txt,
    rect,
    block,
    shape,
    title,
    caption,
    save,
    sprite,
    group,
    anim,
    rule,
    sq,
    ink,
    red,
    bg,
    muted,
    border,
    dark,
  } = ctx;
  await panels(ctx);
  const auto = ctx.info.auto;
  const proof = "profile/reports/Evidence.md";
  const compact = (s, n) => (s.length <= n ? s : s.slice(0, n - 1) + "…");
  const cases = c.review.showcase;
  const src = (repo, path) =>
    "https://github.com/" +
    c.username +
    "/" +
    repo +
    (path ? "/blob/main/" + path : "");
  const quote = (x, y, line, size = 22, shade = ink, t = 0) =>
    txt(x, y, line, size, shade, t, "middle");
  const box = (x, y, w, h, shade = sq[0]) => rect(x, y, w, h, shade, 10);
  const trace = (x, y, endX, endY, delay = 0, col = sq[2]) => {
    const n = Math.max(1, Math.ceil(Math.hypot(endX - x, endY - y) / 14));
    for (let j = 0; j < n; j++)
      block(
        Math.round(x + ((endX - x) * j) / n) - 3,
        Math.round(y + ((endY - y) * j) / n) - 3,
        7,
        col,
        delay + (j / n) * 0.46,
      );
  };
  const wrap = (x, y, s, width, size = 21, col = ink, delay = 0) => {
    let row = "",
      idx = 0;
    for (const word of s.split(" ")) {
      if ((row + word).length > width && row) {
        txt(x, y + idx * 29, row.trim(), size, col, delay + idx * 0.09);
        idx++;
        row = "";
      }
      row += word + " ";
    }
    txt(x, y + idx * 29, row.trim(), size, col, delay + idx * 0.09);
  };
  title("In 30 seconds");
  caption("Security engineering / " + (d.signalDate || d.asOf));
  txt(
    36,
    113,
    auto.summary,
    Math.min(28, 1970 / auto.summary.length),
    ink,
    0.12,
  );
  txt(
    36,
    163,
    auto.detail,
    Math.min(24, 1970 / auto.detail.length),
    muted,
    0.3,
  );
  txt(36, 210, "Open my portfolio  +", 22, red, 0.52);
  await save(
    "summary",
    1280,
    246,
    auto.summary + " " + auto.detail,
    c.portfolio,
  );
  title("Security knowledge graph");
  caption("Topic / repository / documented term");
  const skillNodes = auto.skills.slice(0, 6);
  skillNodes.forEach(({ area, v, hits }, i) => {
    const y = 88 + i * 75;
    trace(369, y + 29, 465, y + 29, 0.1 * i);
    trace(826, y + 29, 915, y + 29, 0.1 * i + 0.18);
    box(36, y, 335, 58);
    box(464, y, 363, 58, sq[1]);
    box(914, y, 330, 58);
    quote(203, y + 37, area, 21, ink, 0.1 * i);
    quote(645, y + 37, compact(v.name, 25), 21, ink, 0.1 * i + 0.15);
    quote(1079, y + 37, hits[0], 21, ink, 0.1 * i + 0.3);
  });
  if (!skillNodes.length)
    txt(36, 116, "No matching project documentation available.", 22, muted);
  await save(
    "graph",
    1280,
    100 + Math.max(1, skillNodes.length) * 75,
    "Documented connections. " +
      skillNodes.map((x) => x.area + " / " + x.v.name).join(". "),
    proof,
  );
  for (const [i, row] of cases.entries()) {
    const [role, name, repo, path, problem, method, outcome, ...nodes] = row;
    title(role, 630);
    txt(592, 53, "0" + (i + 1), 20, muted, 0, "end");
    txt(36, 111, name, 33, red, 0.15);
    for (const [j, [tag, copy]] of [
      ["Problem", problem],
      ["Decision", method],
      ["Evidence", outcome],
    ].entries()) {
      const y = 161 + 107 * j;
      txt(36, y, tag.toUpperCase(), 17, muted, j * 0.14 + 0.15);
      wrap(36, y + 33, copy, 43, 21, ink, j * 0.14 + 0.3);
    }
    rect(36, 463, 558, 2, border);
    txt(36, 509, "Open project evidence", 22, red, 0.55);
    for (let k = 0; k < 4; k++)
      block(516 + k * 20, 494, 15, sq[k + 1], 0.55 + k * 0.09);
    await save(
      "case-" + i,
      630,
      548,
      [role, name, problem, method, outcome].join(" · "),
      src(repo, path),
    );
  }
  title("Architecture gallery");
  caption("Simplified project flows");
  cases.forEach(([role, name, ...r], i) => {
    const Y = 92 + i * 85;
    txt(38, Y + 43, name, 23, ink, i * 0.14);
    for (const [j, stage] of r.slice(-4).entries()) {
      const X = 294 + 243 * j;
      box(X, Y, 211, 64, j === 3 ? sq[1] : sq[0]);
      if (j < 3) trace(X + 219, Y + 32, X + 245, Y + 32, 0.18 * j);
      quote(X + 105, Y + 40, stage, 21, ink, i * 0.11 + j * 0.13);
    }
  });
  await save(
    "design",
    1280,
    446,
    cases.map((r) => r[1] + ": " + r.slice(-4).join(" to ")).join(". "),
  );
  const matrix = ctx.info.matrix,
    attack = matrix.rows,
    half = Math.ceil(attack.length / 2),
    base = 145 + 60 * half;
  title("CyberRange ATT&CK technique map");
  caption("Synthetic fixtures / " + matrix.date);
  txt(
    36,
    110,
    matrix.total +
      " Sigma rules     " +
      matrix.count +
      " technique IDs     " +
      attack.length +
      " tactics",
    27,
    ink,
    0.09,
  );
  attack.forEach(([t, n, list], i) => {
    const X = 36 + 610 * Math.floor(i / half),
      Y = 168 + 60 * (i % half);
    txt(X, Y, t, 20, ink, i * 0.06);
    for (let k = 0; k < 14; k++)
      block(
        X + 275 + 19 * k,
        Y - 15,
        15,
        k < list.length ? sq[Math.min(4, Math.ceil(n / 4))] : sq[0],
        i * 0.06 + k * 0.04,
      );
    txt(X + 575, Y, list.length, 21, red, 0.4 + i * 0.06, "end");
  });
  rule(base);
  txt(
    36,
    base + 47,
    "Squares count technique IDs per tactic. Colour indicates rule count. Lab data only.",
    21,
    muted,
    0.5,
  );
  await save(
    "attack",
    1280,
    base + 86,
    "CyberRange technique IDs per tactic. " +
      attack.map((r) => r[0] + " " + r[2].length).join(", ") +
      ". Fixture testing only.",
    src("Cyber-RANGE-Enterprise", "docs/ATTACK_COVERAGE.md"),
  );
  title("Detection inventory");
  caption("Public projects / open evidence  +");
  const totals = [
    ["Definitions", auto.total],
    ["Unique ATT&CK IDs", auto.ids.length],
    ["Repositories", auto.projects],
  ];
  totals.forEach(([label, value], i) => {
    const x = 36 + i * 407;
    box(x, 86, 390, 120);
    txt(x + 20, 122, label, 21, muted, 0.09 * i);
    txt(x + 20, 183, value, 46, red, 0.12 * i);
    for (let k = 0; k < 9; k++)
      block(
        x + 303 + (k % 3) * 22,
        121 + Math.floor(k / 3) * 22,
        17,
        sq[((k + i) % 4) + 1],
        0.08 * i + 0.05 * k,
      );
  });
  const rows = auto.sources.slice(0, 6);
  rows.forEach((r, i) => {
    const y = 260 + 59 * i;
    txt(
      36,
      y,
      compact(auto.ranked.find((v) => v.r.name === r.name)?.name || r.name, 25),
      23,
      ink,
      0.12 * i,
    );
    txt(415, y, r.kind, 22, muted, 0.12 * i);
    const n = Math.round(
      (20 * r.total) / Math.max(...rows.map((s) => s.total)),
    );
    for (let j = 0; j < 20; j++)
      block(
        563 + j * 19,
        y - 16,
        15,
        j < n ? sq[3] : sq[0],
        i * 0.12 + j * 0.032,
      );
    txt(1080, y, r.total + " rules", 21, ink, 0.14 * i, "end");
    txt(1240, y, r.ids.length + " IDs", 21, red, 0.14 * i, "end");
  });
  const bottom = 259 + rows.length * 59;
  txt(
    36,
    bottom,
    "Recognised definitions only. Shared IDs count once. No production telemetry.",
    21,
    muted,
  );
  await save(
    "detection",
    1280,
    bottom + 42,
    auto.detail + " " + rows.map((r) => r.name + " " + r.total).join(", "),
    proof,
  );
  title("Research performance");
  caption("Controlled tests / source reports");
  const tests = [
    ["IdentitySentinel", "24 tests passed", "4.62 seconds"],
    ["CyberRange", "50 rule pairs", "100 labelled fixtures"],
    ["AIPT-RF", "2 of 3 models ran", "Synthetic smoke test"],
  ];
  tests.forEach(([label, v, sub], i) => {
    const x = 36 + 406 * i;
    box(x, 87, 391, 164);
    txt(x + 20, 130, label, 22, muted, 0.14 * i);
    txt(x + 20, 184, v, 28, ink, 0.14 * i + 0.12);
    txt(x + 20, 224, sub, 20, red, 0.14 * i + 0.28);
  });
  txt(
    36,
    303,
    "The public AIPT-RF report has no completed human baseline. A comparison is pending.",
    21,
    muted,
    0.6,
  );
  await save(
    "benchmark",
    1280,
    340,
    "Project-reported results: " +
      tests.flat().join(", ") +
      ". No human comparison in the published smoke report.",
    src("tarun-repo", "results/FINAL_RESEARCH_REPORT.md"),
  );
  title("Open-source maintenance");
  caption("Public file checks / " + d.asOf);
  const order = [
    "cloundsentinel",
    "IdentitySentinel",
    "Cyber-RANGE-Enterprise",
    "FORENSIC-NEXUS",
    "cybersaathi",
    "NadaVerse",
    "local-ai-siem",
    "SENTINEL-IOT",
  ];
  const files = a.files
    .sort(
      (x, y) =>
        (order.includes(x.name) ? order.indexOf(x.name) : 100) -
        (order.includes(y.name) ? order.indexOf(y.name) : 100),
    )
    .slice(0, 8);
  ["README", "Licence", "Policy", "CI", "Updates", "Files"].forEach((s, i) =>
    quote(490 + 135 * i, 107, s, 19, muted),
  );
  files.forEach((r, i) => {
    const y = 153 + 45 * i;
    txt(36, y, r.name.slice(0, 29), 21, ink, i * 0.08);
    indicators.forEach((p, j) =>
      block(
        480 + 135 * j,
        y - 18,
        21,
        r.files[p] ? red : sq[0],
        i * 0.08 + j * 0.07,
      ),
    );
    quote(1165, y, r.score + "/5", 21, ink, 0.28 + i * 0.08);
  });
  if (!files.length) txt(36, 157, "File checks unavailable.", 22, muted);
  const H = 206 + 45 * Math.max(1, files.length);
  txt(
    36,
    H - 42,
    "One point per file found. A check does not establish that a control works.",
    21,
    muted,
    0.55,
  );
  await save(
    "hygiene",
    1280,
    H,
    "Repository file checks. " +
      files.map((r) => r.name + " " + r.score + "/5").join("; "),
    "profile/reports/" + d.asOf.slice(0, 7) + ".md",
  );
  title("Maintenance report");
  caption("Open the monthly report");
  [
    ["Active originals", a.active.length],
    ["First published", a.recent.length],
    ["Quiet over " + c.review.inactiveDays + " days", a.idle.length],
    [
      "Median close time",
      a.resolution == null ? "—" : a.resolution.toFixed(1) + " h",
    ],
    ["Releases / 90 days", a.releases ?? "—"],
    ["Sites checked", a.sites.length],
  ].forEach(([label, v], i) => {
    const x = 36 + 406 * (i % 3),
      y = 90 + 105 * Math.floor(i / 3);
    txt(x, y + 18, label, 20, muted, i * 0.08);
    txt(x, y + 64, v, 32, red, 0.16 + i * 0.08);
  });
  txt(
    36,
    327,
    "Creation counts cover this month. A dash means no usable history was available.",
    20,
    muted,
    0.58,
  );
  await save(
    "maintenance",
    1280,
    366,
    "Monthly report. " +
      a.active.length +
      " non-archived original repositories. " +
      a.idle.length +
      " without recent pushes.",
    "profile/reports/" + d.asOf.slice(0, 7) + ".md",
  );
  title("Contribution history");
  caption("One square per month / daily totals");
  const years = Object.entries(annual(d)),
    max = Math.max(1, ...years.flatMap((x) => x[1]));
  [..."JFMAMJJASOND"].forEach((ch, i) =>
    quote(273 + i * 63, 105, ch, 20, muted),
  );
  years.forEach(([year, months], i) => {
    const Y = 149 + 50 * i;
    txt(38, Y, year, 25, ink, i * 0.08);
    months.forEach((n, k) => {
      const x = 256 + 63 * k;
      block(
        x,
        Y - 28,
        36,
        n ? sq[1 + Math.ceil((3 * Math.log1p(n)) / Math.log1p(max))] : sq[0],
        0.062 * i + k * 0.049,
      );
    });
    txt(
      1240,
      Y,
      months.reduce((s, n) => s + n, 0),
      24,
      red,
      0.15 + i * 0.08,
      "end",
    );
  });
  const historyH = 202 + 50 * years.length;
  txt(
    36,
    historyH - 35,
    "Calendar years through " +
      d.asOf +
      ". Darker or brighter squares indicate more activity.",
    20,
    muted,
    0.6,
  );
  await save(
    "time",
    1280,
    historyH,
    "Contribution time machine. " +
      years.map(([y, l]) => y + " " + l.reduce((s, v) => s + v, 0)).join(". "),
  );
  title("Repository metro");
  caption("From code and documentation  +");
  const used = new Set();
  const routes = auto.routes.map(([name, vs]) => {
    const stations = [...vs]
      .sort((a, b) => Number(used.has(a.name)) - Number(used.has(b.name)))
      .slice(0, 3)
      .map((v) => v.name);
    for (const n of stations) used.add(n);
    return [name, ...stations];
  });
  routes.forEach(([name, ...stations], i) => {
    const y = 128 + i * 105;
    txt(36, y + 8, compact(name, 14), 22, ink, 0.12 * i);
    rect(232, y - 4, 990, 8, [red, muted, sq[2]][i], 3, anim(i * 0.22, "rise"));
    stations.forEach((s, j) => {
      const x = 390 + 338 * j;
      block(x - 16, y - 16, 32, ink, 0.2 * i + 0.14 * j);
      block(x - 8, y - 8, 16, bg, 0.2 * i + 0.14 * j + 0.09);
      quote(x, y + 50, compact(s, 24), 20, ink, 0.15 * i + 0.13 * j);
    });
  });
  if (!routes.length)
    txt(36, 129, "No shared technologies detected.", 22, muted);
  await save(
    "metro",
    1280,
    112 + 105 * Math.max(routes.length, 1),
    "Common technologies. " + routes.map((r) => r.join(" / ")).join(". "),
    proof,
  );
  title("Security skill tree");
  caption("Topic / source term / project");
  const branches = auto.skills
    .slice(0, 4)
    .map((x) => [x.area, x.hits[0], x.v.name]);
  for (const [i, row] of branches.entries()) {
    const Y = 101 + 79 * i;
    trace(190, 223, 382, Y + 29, 0.1 * i);
    row.forEach((v, j) => {
      let X = 382 + j * 297;
      if (j !== 2) trace(X + 250, Y + 29, X + 297, Y + 29, 0.2 * j);
      box(X, Y, 250, 58, j === 2 ? sq[1] : sq[0]);
      quote(
        X + 125,
        Y + 37,
        compact(v, 21),
        Math.min(21, 392 / v.length + 1),
        ink,
        i * 0.11 + j * 0.22,
      );
    });
  }
  box(35, 183, 205, 80);
  quote(137, 230, "Engineering", 23, red);
  await save(
    "tree",
    1280,
    436,
    "Project evidence · " + branches.flat().join(" · "),
    proof,
  );
  title("Network digital twin");
  caption("Simulated / segmented enterprise lab");
  const nodes = [
    [151, 216, "Clients"],
    [441, 216, "Gateway"],
    [779, 133, "Identity"],
    [1078, 133, "Cloud"],
    [779, 309, "Logs"],
    [1078, 309, "Analyst"],
  ];
  for (const [i, j] of [
    [0, 1],
    [1, 2],
    [1, 4],
    [2, 3],
    [2, 4],
    [3, 4],
    [4, 5],
  ]) {
    const [x, y] = nodes[i],
      [u, v] = nodes[j];
    trace(x, y, u, v, i * 0.08);
    for (let t = 1; t < 15; t++)
      rect(
        x + ((u - x) * t) / 15,
        y + ((v - y) * t) / 15,
        9,
        9,
        red,
        1,
        ' opacity="0"' + anim(i * 0.38 + t * 0.08, "packet"),
      );
  }
  for (const x of [290, 602, 932])
    for (let i = 0; i < 25; i++) rect(x, 94 + i * 12, 2, 6, border);
  nodes.forEach(([x, y, name], i) => {
    const path = (Y, shade) =>
      shape("M" + (x - 85) + " " + Y + "l85 -32 85 32 -85 32Z", shade);
    path(y + 17, sq[1]);
    path(y + 6, sq[0]);
    group(0.14 * i, () => {
      for (let j = 0; j < (i === 0 || i === 5 ? 1 : 3); j++) {
        const Y = y - 23 - j * 16;
        rect(x - 39, Y, 78, 17, ink, 2);
        rect(x - 31, Y + 5, 39, 5, bg, 1);
        block(x + 21, Y + 4, 8, red);
      }
    });
    quote(x, y + 70, name, 21, ink, 0.14 * i);
  });
  txt(
    36,
    456,
    "Simulated event path: access request, policy decision, log review.",
    21,
    muted,
    0.5,
  );
  await save(
    "twin",
    1280,
    base + 47,
    "Simulated digital twin of clients, gateway, identity, cloud, logs and analyst.",
  );
  title("Workspace");
  caption(dark ? "Night shift" : "Day shift");
  const window = dark ? "#2D2029" : "#F4D9C1";
  box(802, 82, 434, 311, window);
  for (let i = 0; i < 29; i++) {
    const h = 37 + Math.floor((68 * (1 + Math.sin(i * 2.45))) / 2);
    rect(808 + i * 14, 386 - h, 13, h, muted, 1);
    for (let n = 0; n < Math.floor(h / 15); n++)
      if ((n + i) % 3 === 1)
        block(811 + i * 14, 379 - n * 15, 5, bg, 0.035 * i);
  }
  for (let i = -6; i <= 6; i++)
    for (let j = -6; j <= 6; j++)
      if (i * i + j * j < 39 && (!dark || (i - 3) ** 2 + (j + 2) ** 2 > 27))
        block(
          1121 + 8 * i,
          169 + 8 * j,
          7.6,
          dark ? ink : sq[2],
          (i + j + 12) * 0.042,
        );
  rect(1012, 82, 9, 312, bg);
  rect(49, 384, 1181, 20, ink, 3);
  rect(108, 404, 25, 54, muted);
  rect(1148, 404, 25, 54, muted);
  for (let col = 0; col < 2; col++) {
    const X = 74 + 352 * col;
    rect(X + 145, 275, 39, 92, muted);
    rect(X + 103, 359, 122, 11, ink);
    rect(X, 113, 332, 203, ink, 10);
    rect(X + 12, 126, 308, 164, bg, 3);
    block(X + 159, 298, 10, red, 0.11);
    if (!col)
      for (let k = 0; k < 9; k++) {
        const pad = (k % 4) * 13;
        for (let l = 0; l < 4; l++)
          rect(
            X + 25 + pad + l * 57,
            142 + k * 16,
            29 + ((l + k) % 3) * 9,
            7,
            [sq[3], sq[2], muted, red][(k + l) % 4],
            2,
            anim(k * 0.1 + l * 0.08),
          );
      }
    else
      for (let k = 0; k < 18; k++)
        for (let j = 0; j < 9; j++)
          block(
            X + 24 + k * 16,
            140 + j * 15,
            12,
            sq[(k * 11 + j * 3 + k * j) % 5],
            k * 0.04 + 0.06 * j,
          );
  }
  rect(266, 373, 256, 10, sq[3]);
  rect(729, 321, 44, 63, red, 8);
  shape("M769 330h17v32h-17", "none", red, 7);
  // Original miniature instrument resting on the desk.
  sprite(
    [
      "000110000",
      "001111000",
      "000110000",
      "000110000",
      "000110000",
      "000110000",
      "001111000",
      "011221100",
      "011221100",
      "001221000",
      "011221100",
      "111221110",
      "111111110",
      "011111100",
      "001111000",
    ],
    917,
    270,
    15,
    0.14,
  );
  rect(977, 145, 6, 232, ink, 1);
  rect(988, 145, 2, 232, red, 1);
  await save(
    "desk",
    1280,
    489,
    "Pixel workspace with twin monitors, a violin and a " +
      (dark ? "moon" : "sun") +
      ".",
  );
  title("Digital identity", 630);
  for (let k = 0; k < 7; k++)
    for (let j = 0; j < 30; j++) {
      const angle = 0.6 + j * 0.157;
      const x = 151 + (26 + k * 11) * Math.cos(angle),
        y = 208 + (31 + k * 14) * Math.sin(angle);
      if ((j + k * 7) % 29 !== 0)
        block(
          Math.round(x),
          Math.round(y),
          7,
          k % 2 ? red : sq[2],
          j * 0.032 + k * 0.04,
        );
    }
  txt(273, 159, c.name, 35, ink, 0.25);
  txt(273, 207, "@" + c.username, 22, red, 0.36);
  txt(273, 251, "Illustrated ID", 20, muted, 0.5);
  txt(273, 292, "No biometric data", 19, muted, 0.6);
  await save(
    "identity",
    630,
    367,
    "Abstract identity artwork without biometric data",
  );
  title("Code garden", 630);
  const maxMonth = Math.max(...mSafe(d), 1);
  mSafe(d).forEach((n, i) => {
    const x = 42 + i * 46,
      h = n ? Math.ceil((7 * Math.log1p(n)) / Math.log1p(maxMonth)) : 0;
    rect(x, 277, 43, 8, sq[1]);
    for (let j = 0; j < h; j++) {
      block(x + 16, 259 - 20 * j, 16, red, i * 0.07 + j * 0.08);
      block(
        x + (j % 2 ? 0 : 30),
        252 - 20 * j,
        14,
        sq[2],
        i * 0.07 + j * 0.08 + 0.08,
      );
    }
    quote(x + 20, 316, "JFMAMJJASOND"[i], 18, muted);
  });
  await save(
    "garden",
    630,
    367,
    "Monthly contributions as growing plants. " + mSafe(d).join(", "),
  );
}
function mSafe(d) {
  return annual(d)[d.asOf.slice(0, 4)];
}
