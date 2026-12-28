export async function panels(ctx) {
  const {
    txt,
    rect,
    block,
    title,
    caption,
    rule,
    save,
    group,
    ink,
    red,
    muted,
    bg,
    sq,
    border,
    d,
    a,
    info,
  } = ctx;
  const { roles, matrix: m, momentum, timeline } = info;
  const clip = (s, n) => (s.length > n ? s.slice(0, n - 1) + "…" : s);
  const cell = (x, y, w, h) => rect(x, y, w, h, sq[0], 10);
  const report = "profile/reports/" + d.asOf.slice(0, 7) + ".md";
  title("Find a project by role");
  caption("Open project catalogue  +");
  roles.forEach(({ area, name, related }, i) => {
    const x = 36 + (i % 2) * 612,
      y = 86 + Math.floor(i / 2) * 142;
    cell(x, y, 596, 126);
    txt(x + 20, y + 34, area.toUpperCase(), 19, muted, 0.08 * i);
    txt(x + 20, y + 73, clip(name, 30), 27, red, 0.1 * i);
    txt(
      x + 20,
      y + 105,
      related.length
        ? "Also explore  /  " + clip(related[0].r.name, 30)
        : "See the linked case study",
      18,
      ink,
      0.12 * i,
    );
    for (let j = 0; j < 4; j++)
      block(
        x + 552 - (j % 2) * 16,
        y + 19 + Math.floor(j / 2) * 16,
        12,
        sq[((j + i) % 4) + 1],
        i * 0.11 + j * 0.06,
      );
  });
  await save(
    "roles",
    1280,
    388,
    roles.map((r) => r.area + " — " + r.name).join(". ") +
      ". Download the project catalogue.",
    "profile/exports/Project-Catalogue.pdf",
  );
  title("Detection engineering");
  caption("CyberRange / " + m.date);
  const entries = Object.entries(m.families).sort((a, b) => b[1] - a[1]);
  entries.forEach(([key, n], i) => {
    const y = 114 + i * 49;
    txt(
      38,
      y,
      { WIN: "Windows", LNX: "Linux", NET: "Network", CLOUD: "Cloud" }[key] ||
        key,
      23,
      ink,
      i * 0.08,
    );
    const step = Math.min(24, 910 / entries[0][1]);
    for (let j = 0; j < entries[0][1]; j++)
      block(
        240 + j * step,
        y - 18,
        step * 0.79,
        j < n ? sq[j % 6 === 5 ? 4 : 3] : sq[0],
        j * 0.022 + i * 0.12,
      );
    txt(1238, y, n, 25, red, 0.6, "end");
  });
  const end = 114 + entries.length * 49;
  rule(end - 6);
  txt(
    36,
    end + 38,
    m.total +
      " distinct Sigma rules grouped by rule ID prefix. Synthetic tests only.",
    21,
    muted,
  );
  await save(
    "rules",
    1280,
    end + 73,
    entries.map(([k, n]) => k + " " + n).join(", ") + " Sigma rules by source.",
    "profile/reports/Evidence.md",
  );
  title("Repository security posture");
  caption("Public files / " + d.asOf);
  const paths = [
    "SECURITY.md",
    ".github/workflows/ci.yml",
    ".github/dependabot.yml",
  ];
  paths.forEach((p, i) => {
    let x = 36 + i * 407,
      n = a.files.filter((r) => r.files[p]).length;
    cell(x, 84, 390, 146);
    txt(
      x + 20,
      121,
      ["Security policy", "CI workflow", "Dependabot"][i],
      22,
      ink,
    );
    txt(
      x + 20,
      174,
      a.files.length ? n + " / " + a.files.length : "Unavailable",
      35,
      red,
      0.12 * i,
    );
    for (let j = 0; j < 22; j++)
      block(
        x + 20 + j * 16,
        195,
        12,
        j < Math.round((n * 22) / a.files.length) ? red : border,
        j * 0.032 + i * 0.11,
      );
  });
  txt(
    36,
    278,
    "Exact paths in scanned repositories. Open the report to inspect each file check.",
    21,
    muted,
  );
  await save(
    "posture",
    1280,
    313,
    paths
      .map(
        (p) =>
          p +
          " found in " +
          a.files.filter((r) => r.files[p]).length +
          " of " +
          a.files.length,
      )
      .join(". "),
    report,
  );
  title("Project momentum");
  caption("Last 56 days / " + d.asOf);
  txt(36, 106, "Repository", 20, muted);
  txt(536, 106, "Weekly commits", 20, muted);
  txt(1005, 106, "Prior 28d", 19, muted, 0, "end");
  txt(1235, 106, "Last 28d", 19, muted, 0, "end");
  const rows = momentum.slice(0, 6);
  const max = Math.max(1, ...rows.flatMap((r) => r.weeks));
  rows.forEach((r, i) => {
    const y = 152 + 46 * i;
    txt(36, y, clip(r.name, 32), 22, ink, 0.1 * i);
    r.weeks.forEach((v, j) =>
      block(
        536 + j * 34 + (j >= 4 ? 12 : 0),
        y - 21,
        26,
        sq[v ? Math.ceil(4 * Math.sqrt(v / max)) : 0],
        0.08 * i + 0.06 * j,
      ),
    );
    txt(1005, y, r.previous, 22, muted, 0.1 * i, "end");
    txt(1235, y, r.current, 23, red, 0.1 * i, "end");
  });
  if (!rows.length)
    txt(36, 158, "No recent commit sample available.", 22, muted);
  const bottom = 167 + Math.max(rows.length, 1) * 46;
  txt(
    36,
    bottom,
    "Up to 30 recent commits per repository. Darker or brighter squares mean more activity.",
    20,
    muted,
  );
  await save(
    "momentum",
    1280,
    bottom + 36,
    "Sampled commits over the last 28 days. " +
      rows.map((r) => r.name + " " + r.current).join(", "),
    "profile/reports/Evidence.md",
  );
  title("Technology timeline");
  caption("Displayed stack / observation dates");
  const events = timeline.slice(-4);
  events.forEach((e, i) => {
    const y = 115 + i * 75;
    block(38, y - 19, 20, red, 0.12 * i);
    txt(82, y, e.date, 22, ink, 0.12 * i);
    txt(
      281,
      y,
      e.baseline
        ? "First snapshot  /  " + e.added.length + " tools"
        : clip(
            [
              "Added " + (e.added.join(", ") || "none"),
              "Left stack " + (e.removed.join(", ") || "none"),
            ].join("   "),
            67,
          ),
      22,
      red,
      0.1 * i,
    );
    txt(
      281,
      y + 30,
      e.baseline
        ? clip(e.added.join(" · "), 80)
        : "Changes reflect the displayed stack and ranking.",
      19,
      muted,
      0.15 * i,
    );
  });
  if (!events.length)
    txt(36, 116, "Waiting for the first authenticated snapshot.", 22, muted);
  let y = 128 + Math.max(1, events.length) * 75;
  txt(
    36,
    y,
    "Observation dates show when a tool appeared here. Open the complete history.",
    20,
    muted,
  );
  await save(
    "evolution",
    1280,
    y + 36,
    "Technology stack changes by observation date. " +
      events.map((e) => e.date + " " + e.added.join(", ")).join(". "),
    "profile/reports/Evidence.md",
  );
  // Pixel-art operations room. The activity trace is illustrative.
  title("Security operations centre");
  caption("Illustrated lab / simulated events");
  cell(36, 85, 812, 386);
  for (let i = 0; i < 3; i++) {
    const x = 69 + 252 * i;
    group(0.12 * i, () => {
      rect(x, 113, 238, 148, bg, 6);
      rect(x + 110, 261, 18, 23, muted);
      rect(x + 78, 281, 82, 6, muted);
    });
    for (let j = 0; j < 18; j++)
      for (let k = 0; k < 10; k++) {
        const shield = [
          "000000111111000000",
          "000111111111111000",
          "000100000000001000",
          "000100000000101000",
          "000100010001001000",
          "000010001110010000",
          "000010000000010000",
          "000001100001100000",
          "000000011110000000",
          "000000001100000000",
        ];
        let on =
          i === 1
            ? shield[k][j] === "1"
            : i === 0
              ? k >=
                10 - [2, 3, 5, 2, 1, 4, 6, 8, 4, 3, 5, 2, 3, 6, 9, 5, 4, 6][j]
              : k === [5, 5, 5, 3, 7, 1, 8, 5, 5, 5, 4, 6, 2, 7, 5, 5, 5, 5][j];
        block(
          x + 20 + j * 11,
          133 + k * 11,
          8,
          on ? sq[k < 4 ? 4 : 3] : sq[0],
          0.18 * i + 0.045 * j + 0.02 * k,
        );
      }
  }
  // Monitor status lights, keyboards and workstation rack.
  for (let i = 0; i < 3; i++) {
    const x = 69 + 252 * i;
    for (let j = 0; j < 3; j++)
      block(
        x + 193 + 10 * j,
        248,
        6,
        j === 2 ? red : sq[2],
        0.32 + i * 0.09 + j * 0.07,
      );
    rect(x + 12, 120, 45, 4, sq[2], 1);
  }
  for (const x of [115, 665]) {
    rect(x, 276, 92, 24, bg, 3);
    for (let k = 0; k < 18; k++)
      block(
        x + 5 + 9 * (k % 9),
        279 + 9 * Math.floor(k / 9),
        6,
        k % 3 ? sq[2] : red,
        k * 0.04,
      );
  }
  rect(63, 300, 755, 14, red);
  rect(403, 331, 77, 108, bg, 6);
  for (let j = 0; j < 5; j++) {
    rect(410, 339 + j * 19, 63, 15, sq[0], 2);
    rect(417, 344 + j * 19, 27, 5, muted, 1);
    block(453, 343 + j * 19, 6, red, j * 0.14);
    block(462, 343 + j * 19, 6, sq[2], j * 0.14 + 0.07);
  }
  rect(80, 314, 22, 131, muted);
  rect(778, 314, 22, 131, muted);
  for (let i = 0; i < 2; i++) {
    let x = 220 + i * 323;
    group(0.48 + 0.14 * i, () => {
      rect(x, 240, 85, 77, sq[2], 14);
      rect(x, 240, 85, 62, muted, 12);
      rect(x + 10, 248, 65, 46, bg, 8);
      rect(x + 4, 239, 77, 9, red);
      rect(x + 15, 233, 55, 7, red);
      rect(x - 9, 262, 13, 34, red);
      rect(x + 81, 262, 13, 34, red);
      rect(x - 37, 316, 158, 70, sq[2], 13);
      rect(x - 22, 329, 128, 98, bg, 12);
      rect(x - 8, 344, 100, 9, sq[2]);
      for (let k = 0; k < 7; k++) rect(x - 7 + k * 14, 369, 7, 34, sq[0], 2);
      for (const dx of [-42, 110]) {
        rect(x + dx, 358, 17, 44, muted, 3);
        rect(x + dx - 5, 356, 27, 8, ink, 3);
      }
      rect(x + 33, 426, 18, 20, ink);
      rect(x - 11, 444, 107, 7, ink);
    });
  }
  [
    "Collect events",
    "Match a rule",
    "Review evidence",
    "Record a decision",
  ].forEach((s, i) => {
    let y = 140 + i * 88;
    txt(901, y, "0" + (i + 1), 22, red, 0.3 * i);
    txt(956, y, s, 23, ink, 0.3 * i);
    if (i < 3)
      for (let j = 0; j < 4; j++)
        block(910, y + 16 + j * 13, 7, sq[2], 0.3 * i + j * 0.05);
  });
  await save(
    "room",
    1280,
    505,
    "Illustrated operations room with two analysts and three monitors. Simulated workflow from collection to review.",
  );
}
