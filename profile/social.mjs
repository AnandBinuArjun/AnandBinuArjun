import sharp from "sharp";
import fs from "node:fs";
const safe = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
export async function brandAssets(c, d, m) {
  const root = "profile/exports/";
  const a = c.review.showcase;
  for (let i = 0; i < 6; i++) {
    const wide = i === 5,
      w = wide ? 1200 : 1080,
      h = wide ? 627 : 1350;
    let svg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="' +
      w +
      '" height="' +
      h +
      '"><rect width="100%" height="100%" fill="#140A0B"/>';
    function label(x, y, s, size, fill = "#FBF3EC", weight = 600) {
      svg +=
        '<text font-family="DejaVu Sans,sans-serif" font-weight="' +
        weight +
        '" x="' +
        x +
        '" y="' +
        y +
        '" fill="' +
        fill +
        '" font-size="' +
        size +
        '">' +
        safe(s) +
        "</text>";
    }
    function bar(x, y, w, h, color) {
      svg +=
        '<rect x="' +
        x +
        '" y="' +
        y +
        '" width="' +
        w +
        '" height="' +
        h +
        '" fill="' +
        color +
        '" rx="3"/>';
    }
    function prose(x, y, text, n, size, fill) {
      let line = "",
        k = 0;
      for (const word of text.split(" ")) {
        if (line.length + word.length > n) {
          label(x, y + k * size * 1.38, line, size, fill, 400);
          k++;
          line = "";
        }
        line += word + " ";
      }
      label(x, y + k * size * 1.38, line, size, fill, 400);
    }
    const accent = "#FF6567",
      muted = "#DBBDB7";
    const colors = ["#311618", "#66141A", "#AF1822", "#EA2736", accent];
    const card = a[i - 1];
    for (let j = 0; j < 4; j++)
      bar(
        64 + (j % 2) * 20,
        59 + Math.floor(j / 2) * 20,
        16,
        16,
        colors[j + 1],
      );
    label(123, 90, "ANAND BINU ARJUN", 27);
    label(w - 260, 89, wide ? "GITHUB" : "0" + (i + 1) + " / 05", 25, accent);
    bar(64, 130, w - 128, 2, "#5F3B3B");
    if (!card) {
      label(60, wide ? 228 : 282, "Security", wide ? 74 : 112);
      label(60, wide ? 309 : 410, "engineering", wide ? 74 : 112, accent);
      if (!wide) {
        label(66, 514, "Four projects. Four design decisions.", 40, muted, 400);
        a.forEach(([name, repo], j) => {
          label(66, 940 + 70 * j, "0" + (j + 1), 28, accent);
          label(155, 940 + 70 * j, name, 36);
          label(646, 940 + 70 * j, repo, 33, muted);
        });
      } else {
        label(65, 395, "Cloud  /  Identity  /  SOC  /  DFIR", 31, muted, 400);
        label(
          65,
          477,
          d.repos +
            " public repos   ·   " +
            m.annual.total +
            " contributions YTD",
          27,
        );
      }
      const side = wide ? 15 : 21;
      const grid = d.days.slice(-Math.floor((wide ? 420 : 940) / side) * 7);
      const peak = Math.max(1, ...grid.map((z) => z[1]));
      grid.forEach(([, v], j) =>
        bar(
          (wide ? 697 : 67) + Math.floor(j / 7) * side,
          (wide ? 229 : 626) + (j % 7) * side,
          side - 3,
          side - 3,
          colors[v ? 1 + Math.ceil(3 * Math.sqrt(v / peak)) : 0],
        ),
      );
    } else {
      label(64, 215, card[0].toUpperCase(), 32, accent);
      label(60, 328, card[1], Math.min(92, 1370 / card[1].length));
      const stages = card.slice(-4);
      stages.forEach((s, j) => {
        bar(66 + j * 238, 407, 218, 94, colors[j === 3 ? 2 : 0]);
        label(79 + j * 238, 465, s, Math.min(27, 290 / s.length));
      });
      for (const [j, key] of [
        "PROBLEM",
        "DESIGN CHOICE",
        "EVIDENCE",
      ].entries()) {
        label(64, 618 + j * 194, key, 25, accent);
        prose(64, 677 + j * 194, card[4 + j], 43, 37, "#FBF3EC");
      }
    }
    bar(64, h - 117, w - 128, 2, "#5F3B3B");
    label(64, h - 53, new URL(c.portfolio).hostname, 27, muted);
    label(w - 340, h - 53, d.asOf, 25, muted);
    await sharp(Buffer.from(svg + "</svg>"))
      .png()
      .toFile(root + (wide ? "linkedin" : "instagram-0" + (i + 1)) + ".png");
  }
  const links = a.map(
    (r) =>
      r[1] +
      " — https://github.com/" +
      c.username +
      "/" +
      r[2] +
      "/blob/main/" +
      r[3],
  );
  fs.writeFileSync(
    root + "captions.txt",
    [
      "LinkedIn",
      "How do I distinguish an unknown access decision from a safe one? How do I know a detection handles normal events? I documented the design choices behind four security projects and linked the implementation or test evidence for each.",
      ...links,
      "The detection metrics come from synthetic fixtures. The forensic platform is in alpha.",
      "Instagram",
      "Four security engineering projects, from cloud events to digital evidence. Swipe through the problem, the design decision and what I tested. Explore the repositories through my portfolio at " +
        c.portfolio,
      "#Cybersecurity #DetectionEngineering #CloudSecurity #DigitalForensics",
    ].join("\n\n") + "\n",
  );
  fs.writeFileSync(
    root + "portfolio-stats.csv",
    "as_of,public_repositories,followers,stars,calendar_day_sum,github_headline,year_to_date\n" +
      [
        d.asOf,
        d.repos,
        d.followers,
        d.stars,
        d.total,
        d.githubHeadline,
        m.annual.total,
      ].join(",") +
      "\n",
  );
}
