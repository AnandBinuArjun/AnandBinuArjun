import PDFDocument from "pdfkit";
import sharp from "sharp";
import fs from "node:fs";
import { finished } from "node:stream/promises";
export async function exportsForProfile(c, d, m, info) {
  fs.mkdirSync("profile/exports", { recursive: true });
  const pdf = new PDFDocument({
    size: "A4",
    margin: 0,
    info: {
      Title: c.fullName + " | Security engineering",
      Author: c.fullName,
      CreationDate: new Date(d.asOf + "T00:00:00Z"),
    },
  });
  const out = fs.createWriteStream(c.availability.cv);
  pdf.pipe(out);
  const dark = "#201519",
    red = "#A31020";
  function text(x, y, s, size = 11, color = dark, bold = false, opts = {}) {
    pdf
      .font(bold ? "Helvetica-Bold" : "Helvetica")
      .fontSize(size)
      .fillColor(color)
      .text(s, x, y, { width: 550 - x, ...opts });
  }
  function section(y, label) {
    pdf.rect(44, y + 2, 8, 8).fill(red);
    text(61, y, label.toUpperCase(), 11, red, true);
    pdf
      .moveTo(44, y + 19)
      .lineTo(550, y + 19)
      .lineWidth(0.6)
      .stroke("#DACACC");
  }
  text(44, 38, c.fullName, 27, dark, true);
  text(44, 77, c.role, 15, red, true);
  text(
    44,
    105,
    c.location +
      "    /    " +
      c.links.Email.replace("mailto:", "") +
      "    /    " +
      new URL(c.portfolio).host,
    11,
  );
  text(44, 126, "GitHub  /  " + c.username, 10, red, true, {
    link: c.links.GitHub,
  });
  text(245, 126, "LinkedIn profile", 10, red, true, { link: c.links.LinkedIn });
  text(410, 126, "Portfolio", 10, red, true, { link: c.portfolio });
  section(164, "Experience");
  text(44, 198, c.impact.role, 14, dark, true);
  text(44, 221, c.cv.period, 10, red);
  text(44, 245, c.cv.description[0], 11);
  text(44, 285, c.cv.description[1], 11);
  section(351, "Technical skills in public projects");
  const { skills, ranked, detail } = info.auto;
  skills.forEach(({ area, hits, v, url }, i) => {
    text(
      44,
      382 + 13 * i,
      area +
        "  /  " +
        hits.slice(0, 2).join(", ") +
        "  /  " +
        v.name.slice(0, 32),
      10,
      dark,
      false,
      { link: url, width: 505 },
    );
  });
  if (!skills.length)
    text(44, 390, "Project documentation unavailable for this refresh.", 10);
  section(495, "Selected projects    /    " + (d.signalDate || d.asOf));
  ranked.slice(0, 4).forEach(({ name, r, primary, reviewed, skills }, i) => {
    const link = reviewed
      ? r.url + "/blob/" + (r.oid || "HEAD") + "/" + reviewed[3]
      : r.url;
    text(
      44,
      527 + i * 35,
      primary +
        "  /  " +
        name.slice(0, 28) +
        "  /  " +
        (r.language || "Source"),
      11,
      red,
      true,
      { link },
    );
    const description =
      reviewed?.[5] ||
      "Documented topics include " +
        skills
          .flatMap((s) => s.hits)
          .slice(0, 3)
          .join(", ") +
        ".";
    text(44, 541 + i * 35, description.slice(0, 90), 10);
  });
  text(44, 675, detail, 10, red);
  section(704, "Education and certifications");
  text(
    44,
    738,
    c.education.degree + "   /   " + c.education.university,
    12,
    dark,
    true,
  );
  text(
    44,
    760,
    c.research.topic + " using " + c.research.method.toLowerCase() + ".",
    10,
  );
  text(
    44,
    781,
    "Red Hat Certified System Administrator (RHCSA)   /   Red Hat Certified Engineer (RHCE)",
    10,
  );
  pdf.end();
  await finished(out);
  for (const [key, p] of [
    ["week", m.weekly],
    ["month", m.monthly],
    ["year", m.annual],
  ]) {
    const escape = (s) =>
      String(s).replaceAll("&", "&amp;").replaceAll("<", "&lt;");
    let svg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350"><rect width="1080" height="1350" fill="#140A0B"/>';
    const line = (x, y, s, size, col = "#FBF3EC") =>
      (svg +=
        '<text x="' +
        x +
        '" y="' +
        y +
        '" font-weight="bold" font-family="monospace" font-size="' +
        size +
        '" fill="' +
        col +
        '">' +
        escape(s) +
        "</text>");
    line(70, 102, "@" + c.username + "   /   " + p.prefix, 32, "#FF8587");
    line(65, 212, key === "week" ? "WEEK IN CODE" : key === "month" ? "MONTH IN CODE" : "YEAR IN CODE", 80);
    line(61, 432, p.total, 174, "#FF5A5E");
    line(70, 505, "GitHub contributions", 43);
    const series =
      key === "week"
        ? d.days.slice(-7).map((x) => x[1])
        : key === "month"
          ? d.days.filter((x) => x[0].startsWith(p.prefix)).map((x) => x[1])
          : m.months.map((mo, i) => (mo.startsWith(p.prefix) ? m.totals[i] : 0));
    const step = 940 / series.length;
    series.forEach((v, i) => {
      for (let j = 0; j < 10; j++) {
        const col =
          j < (10 * v) / Math.max(1, ...series)
            ? j > 6
              ? "#FF8080"
              : "#E1141A"
            : "#341317";
        svg +=
          '<rect x="' +
          (70 + i * step) +
          '" y="' +
          (856 - 27 * j) +
          '" width="' +
          (step - 6) +
          '" height="21" fill="' +
          col +
          '" rx="3"/>';
      }
    });
    line(70, 970, p.active + " active days", 37);
    line(70, 1032, p.created + " new repositories", 37);
    line(70, 1094, "Peak day   " + (p.peak?.[0] || "—"), 37);
    line(70, 1200, "Through " + d.asOf + " UTC", 28, "#D2AAA7");
    line(70, 1270, c.fullName, 37, "#FF8587");
    await sharp(Buffer.from(svg + "</svg>"))
      .png()
      .toFile("profile/exports/" + key + ".png");
  }
}
